// extension.js - EcoCode VS Code Extension
// Author: Alamin Mohaddis Hasan (SUKD2302289) - SEGi University FYP-2
//
// This extension integrates EcoCode's analysis engine directly into VS Code.
// It calls the EcoCode FastAPI backend on file save and maps the results
// to VS Code's native Diagnostics API - showing squiggly lines, hover
// tooltips, and quick-fix suggestions exactly like a linter.
//
// Architecture:
//   VS Code (this file)  →  POST /analyze/quick  →  FastAPI backend
//   FastAPI results      →  VS Code Diagnostics  →  Squiggly lines in editor


'use strict'

const vscode = require('vscode')

// - Constants -------------------------------
const EXTENSION_ID    = 'ecocode'
const DIAGNOSTIC_SOURCE = 'EcoCode'

// Severity labels map to VS Code DiagnosticSeverity
const SEVERITY_MAP = {
  high:   vscode.DiagnosticSeverity.Error,
  medium: vscode.DiagnosticSeverity.Warning,
  low:    vscode.DiagnosticSeverity.Information,
}

// Emoji for severity in hover messages
const SEVERITY_ICONS = { high: '🔴', medium: '🟡', low: '🟢' }

// - State ---------------------------------
let diagnosticCollection
let statusBarItem
let outputChannel
let isAnalyzing = false

// - Activation ------------------------------
/**
 * Called by VS Code when the extension activates.
 * Sets up diagnostics, status bar, commands, and event listeners.
 */
function activate(context) {
  outputChannel = vscode.window.createOutputChannel('EcoCode')
  outputChannel.appendLine('EcoCode extension activated.')

  // Diagnostic collection - holds all squiggly lines
  diagnosticCollection = vscode.languages.createDiagnosticCollection(EXTENSION_ID)
  context.subscriptions.push(diagnosticCollection)

  // Status bar item - shows score and CO₂ at the bottom of VS Code
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  )
  statusBarItem.command = 'ecocode.analyze'
  statusBarItem.tooltip = 'Click to run EcoCode analysis'
  statusBarItem.text = '$(zap) EcoCode'
  statusBarItem.show()
  context.subscriptions.push(statusBarItem)

  // Register all commands
  context.subscriptions.push(
    vscode.commands.registerCommand('ecocode.analyze', () => {
      const editor = vscode.window.activeTextEditor
      if (!editor) {
        vscode.window.showWarningMessage('EcoCode: No active editor found.')
        return
      }
      if (editor.document.languageId !== 'python') {
        vscode.window.showWarningMessage('EcoCode: Only Python (.py) files are supported.')
        return
      }
      analyzeDocument(editor.document)
    }),

    vscode.commands.registerCommand('ecocode.clearDiagnostics', () => {
      diagnosticCollection.clear()
      setStatusBarIdle()
      outputChannel.appendLine('Diagnostics cleared.')
    }),

    vscode.commands.registerCommand('ecocode.openDashboard', () => {
      const config  = vscode.workspace.getConfiguration(EXTENSION_ID)
      const webUrl  = config.get('webAppUrl', 'http://localhost:5173')
      vscode.env.openExternal(vscode.Uri.parse(`${webUrl}/workspace`))
    }),

    vscode.commands.registerCommand('ecocode.configure', () => {
      vscode.commands.executeCommand(
        'workbench.action.openSettings',
        `@ext:AlaminMohaddis.${EXTENSION_ID}`
      )
    })
  )

  // Auto-analyze on save (if enabled in settings)
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      const config = vscode.workspace.getConfiguration(EXTENSION_ID)
      if (config.get('analyzeOnSave', true) && document.languageId === 'python') {
        analyzeDocument(document)
      }
    })
  )

  // Update status bar when active editor changes
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (!editor || editor.document.languageId !== 'python') {
        statusBarItem.hide()
      } else {
        statusBarItem.show()
      }
    })
  )

  // Register the CodeAction provider for Python files
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider(
      { language: 'python' },
      new EcocodeCodeActionProvider(),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
    )
  )

  // Copy fix to clipboard
  context.subscriptions.push(
    vscode.commands.registerCommand('ecocode.copyFix', (code, name) => {
      vscode.env.clipboard.writeText(code || '')
      vscode.window.showInformationMessage(
        `EcoCode: Green fix for "${name}" copied to clipboard. Paste it to replace your code.`
      )
    })
  )

  // Analyze the currently open Python file on startup
  const activeEditor = vscode.window.activeTextEditor
  if (activeEditor && activeEditor.document.languageId === 'python') {
    // Small delay so VS Code finishes loading first
    setTimeout(() => analyzeDocument(activeEditor.document), 1500)
  }

  outputChannel.appendLine('EcoCode ready. Open a Python file to start analysis.')
}

// - Core Analysis -----------------------------
/**
 * Send the document to the EcoCode backend and process results.
 * Maps patterns → VS Code Diagnostics and updates the status bar.
 */
async function analyzeDocument(document) {
  if (isAnalyzing) return
  isAnalyzing = true

  const config  = vscode.workspace.getConfiguration(EXTENSION_ID)
  const apiUrl  = config.get('apiUrl', 'http://localhost:8000').replace(/\/$/, '')
  const apiKey  = config.get('apiKey', '')
  const device  = config.get('deviceType', 'laptop')

  if (!apiKey) {
    setStatusBarError('API key not set')
    vscode.window.showErrorMessage(
      'EcoCode: API key not configured. Run "EcoCode: Configure Settings" and add your EXTENSION_API_KEY.',
      'Open Settings'
    ).then(choice => {
      if (choice === 'Open Settings') {
        vscode.commands.executeCommand('ecocode.configure')
      }
    })
    isAnalyzing = false
    return
  }

  const code = document.getText()
  if (!code.trim() || code.trim().length < 10) {
    isAnalyzing = false
    return
  }

  setStatusBarLoading()
  outputChannel.appendLine(`\n[${new Date().toLocaleTimeString()}] Analyzing: ${document.fileName}`)

  try {
    const result = await callAnalyzeEndpoint(apiUrl, apiKey, code, device)
    applyDiagnostics(document, result)
    updateStatusBar(result)
    logResults(result)
  } catch (err) {
    handleAnalysisError(err, apiUrl)
  } finally {
    isAnalyzing = false
  }
}

// - API Call -------------------------------
/**
 * Call the /analyze/quick endpoint on the EcoCode backend.
 * Uses node's built-in https/http module - no npm dependencies needed.
 */
function callAnalyzeEndpoint(apiUrl, apiKey, code, deviceType) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ code, device_type: deviceType })
    const url  = new URL(`${apiUrl}/analyze/quick`)
    const isHttps = url.protocol === 'https:'
    const lib  = isHttps ? require('https') : require('http')

    const options = {
      hostname: url.hostname,
      port:     url.port || (isHttps ? 443 : 80),
      path:     url.pathname,
      method:   'POST',
      headers:  {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
        'x-api-key':      apiKey,
      },
      timeout: 30000, // 30 second timeout
    }

    const req = lib.request(options, (res) => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        if (res.statusCode === 401) {
          reject(new Error('Invalid API key. Check your ecocode.apiKey setting.'))
          return
        }
        if (res.statusCode === 422) {
          reject(new Error('Python syntax error in file. Fix syntax errors first.'))
          return
        }
        if (res.statusCode !== 200) {
          reject(new Error(`Server error ${res.statusCode}: ${data.substring(0, 100)}`))
          return
        }
        try {
          resolve(JSON.parse(data))
        } catch {
          reject(new Error('Invalid response from EcoCode server.'))
        }
      })
    })

    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Analysis timed out. Is the EcoCode backend running?'))
    })

    req.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        reject(new Error(`Cannot connect to EcoCode server at ${apiUrl}. Is it running?`))
      } else {
        reject(err)
      }
    })

    req.write(body)
    req.end()
  })
}

// - Diagnostics ------------------------------
/**
 * Convert EcoCode patterns into VS Code Diagnostics.
 * These become the squiggly lines, hover tooltips, and Problems panel entries.
 */
function applyDiagnostics(document, result) {
  const diagnostics = []
  const recs = result.recommendations || []

  recs.forEach((rec) => {
    const lineIndex = Math.max(0, (rec.line_number || 1) - 1)
    const line      = document.lineAt(Math.min(lineIndex, document.lineCount - 1))
    const range     = new vscode.Range(
      new vscode.Position(lineIndex, line.firstNonWhitespaceCharacterIndex),
      new vscode.Position(lineIndex, line.text.length)
    )

    const severity = SEVERITY_MAP[rec.severity] ?? vscode.DiagnosticSeverity.Warning

    // Problems panel  one clean line
    const message = `${rec.pattern_name}  ~${rec.estimated_saving_pct || 0}% energy saving`
    const diagnostic = new vscode.Diagnostic(range, message, severity)
    diagnostic.source = 'EcoCode'
    diagnostic.code   = rec.pattern_id || 'ECOCODE'

    // Hover tooltip  1 line explanation + fix code only
    // Truncate description to first sentence (no walls of text)
    const shortDesc = (rec.description || '').split('.')[0].replace(/at line \d+/i, '').trim()

    // Show only the actual fix lines, skip comment-only lines
    const fixLines = (rec.green_code || '')
      .split('\n')
      .filter(l => l.trim() && !l.trim().startsWith('#'))
      .slice(0, 6)
      .join('\n')

    diagnostic.relatedInformation = [
      new vscode.DiagnosticRelatedInformation(
        new vscode.Location(document.uri, range),
        shortDesc
      ),
      new vscode.DiagnosticRelatedInformation(
        new vscode.Location(document.uri, range),
        `Fix (click 💡):\n${fixLines}`
      ),
    ]

    diagnostic._ecocodeData = rec
    diagnostics.push(diagnostic)
  })

  diagnosticCollection.set(document.uri, diagnostics)
}

// - Code Action Provider (Quick Fix lightbulb) --------------
/**
 * Provides the 💡 Quick Fix lightbulb that appears on EcoCode diagnostics.
 * When clicked, shows the green alternative in a side-by-side diff view.
 */
class EcocodeCodeActionProvider {
  provideCodeActions(document, range, context) {
    const actions = []

    context.diagnostics
      .filter(d => d.source === DIAGNOSTIC_SOURCE)
      .forEach(diagnostic => {
        const rec = diagnostic._ecocodeData
        if (!rec) return

        const lineIndex = Math.max(0, (rec.line_number || 1) - 1)
        const line      = document.lineAt(Math.min(lineIndex, document.lineCount - 1))
        const indent    = ' '.repeat(line.firstNonWhitespaceCharacterIndex)

        // Build clean fix  respect original indentation, skip comment-only lines
        const fixCode = (rec.green_code || '')
          .split('\n')
          .map(l => l.trim() ? `${indent}${l}` : '')
          .join('\n')
          .trimEnd()

        // -- Action 1: Replace the bad line with the fix -----------------
        // This is the main action  user sees red, clicks 💡, bad code gone
        const applyFix = new vscode.CodeAction(
          `⚡ Apply green fix  (~${rec.estimated_saving_pct || 0}% saving)`,
          vscode.CodeActionKind.QuickFix
        )
        applyFix.edit = new vscode.WorkspaceEdit()
        // Replace just the flagged line with the green code
        const replaceRange = new vscode.Range(
          new vscode.Position(lineIndex, 0),
          new vscode.Position(lineIndex, line.text.length)
        )
        applyFix.edit.replace(document.uri, replaceRange, fixCode)
        applyFix.isPreferred  = true   // shows as the primary lightbulb action
        applyFix.diagnostics  = [diagnostic]
        actions.push(applyFix)

        // -- Action 2: Copy to clipboard (if they prefer to paste manually) -
        const copyFix = new vscode.CodeAction(
          `📋 Copy fix to clipboard`,
          vscode.CodeActionKind.QuickFix
        )
        copyFix.command = {
          command: 'ecocode.copyFix',
          title: 'Copy fix',
          arguments: [fixCode, rec.pattern_name || ''],
        }
        copyFix.diagnostics = [diagnostic]
        actions.push(copyFix)
      })

    return actions
  }
}

// - Status Bar ------------------------------
function setStatusBarLoading() {
  statusBarItem.text    = '$(sync~spin) EcoCode: Analyzing...'
  statusBarItem.color   = new vscode.ThemeColor('statusBarItem.prominentForeground')
  statusBarItem.tooltip = 'EcoCode is analyzing your code...'
}

function setStatusBarIdle() {
  statusBarItem.text  = '$(zap) EcoCode'
  statusBarItem.color = undefined
}

function setStatusBarError(msg) {
  statusBarItem.text  = `$(warning) EcoCode: ${msg}`
  statusBarItem.color = new vscode.ThemeColor('statusBarItem.errorForeground')
}

function updateStatusBar(result) {
  const config     = vscode.workspace.getConfiguration(EXTENSION_ID)
  const showCO2    = config.get('showCO2InStatusBar', true)
  const score      = Math.round(result.efficiency_score || 0)
  const patterns   = result.patterns_found || 0
  const co2        = result.carbon?.co2_grams || 0
  const co2Str     = co2 < 0.001 ? '<0.001g' : `${co2.toFixed(6)}g`

  // Color based on score
  if (score >= 70) {
    statusBarItem.color = '#27b67a'       // green - efficient
  } else if (score >= 40) {
    statusBarItem.color = '#faae2b'       // amber - moderate
  } else {
    statusBarItem.color = '#fa5246'       // red - inefficient
  }

  const co2Part = showCO2 ? ` · ${co2Str} CO₂` : ''
  statusBarItem.text    = `$(zap) EcoCode: ${score}/100 · ${patterns} issue${patterns !== 1 ? 's' : ''}${co2Part}`
  statusBarItem.tooltip = [
    `EcoCode Analysis Results`,
    `-------------`,
    `Efficiency Score: ${score}/100`,
    `Patterns found: ${patterns}`,
    `CO₂ per run: ${co2Str}`,
    `CPU: ${(result.runtime?.cpu_percent || 0).toFixed(1)}%`,
    `Memory: ${(result.runtime?.peak_memory_kb || 0).toFixed(2)} KB`,
    `Time: ${(result.runtime?.execution_time_s || 0).toFixed(3)}s`,
    ``,
    `Click to re-analyze`,
  ].join('\n')
}

// - Error Handling ----------------------------
function handleAnalysisError(err, apiUrl) {
  const msg = err.message || 'Unknown error'
  outputChannel.appendLine(`ERROR: ${msg}`)
  setStatusBarError('Error')

  if (msg.includes('ECONNREFUSED') || msg.includes('running')) {
    // Backend not running - show a non-intrusive notification
    vscode.window.setStatusBarMessage(
      `EcoCode: Cannot reach server at ${apiUrl}. Start your backend first.`,
      8000
    )
  } else if (msg.includes('API key')) {
    vscode.window.showErrorMessage(`EcoCode: ${msg}`, 'Open Settings').then(c => {
      if (c === 'Open Settings') vscode.commands.executeCommand('ecocode.configure')
    })
  } else if (msg.includes('syntax error')) {
    // Syntax errors are expected - don't bother the developer
    vscode.window.setStatusBarMessage('EcoCode: Fix Python syntax errors first.', 5000)
    diagnosticCollection.clear()
    setStatusBarIdle()
  } else {
    vscode.window.setStatusBarMessage(`EcoCode: ${msg}`, 6000)
  }
}

// - Logging --------------------------------
function logResults(result) {
  const score    = Math.round(result.efficiency_score || 0)
  const patterns = result.patterns_found || 0
  const co2      = result.carbon?.co2_grams || 0

  outputChannel.appendLine(`Score:    ${score}/100`)
  outputChannel.appendLine(`Patterns: ${patterns}`)
  outputChannel.appendLine(`CO₂/run:  ${co2 < 0.001 ? '<0.001' : co2.toFixed(8)}g`)
  outputChannel.appendLine(`CPU:      ${(result.runtime?.cpu_percent || 0).toFixed(1)}%`)
  outputChannel.appendLine(`Memory:   ${(result.runtime?.peak_memory_kb || 0).toFixed(2)} KB`)
  outputChannel.appendLine(`Time:     ${(result.runtime?.execution_time_s || 0).toFixed(3)}s`)

  if (patterns > 0) {
    outputChannel.appendLine(`\nPatterns found:`)
    ;(result.recommendations || []).forEach((r, i) => {
      outputChannel.appendLine(`  ${i+1}. [${(r.severity||'').toUpperCase()}] ${r.pattern_name} - Line ${r.line_number} (~${r.estimated_saving_pct}% saving)`)
    })
  }
}

// - Deactivation -----------------------------
function deactivate() {
  if (diagnosticCollection) diagnosticCollection.dispose()
  if (statusBarItem)         statusBarItem.dispose()
  if (outputChannel)         outputChannel.dispose()
}

module.exports = { activate, deactivate }
