const vm = require('vm');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

/**
 * Deep equality check for comparing user output against expected output.
 */
function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) {
    return a === b;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    return Math.abs(a - b) < 1e-6;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key]));
  }
  return false;
}

/**
 * Safely clone arguments so user mutations don't corrupt test case display.
 */
function cloneArgs(args) {
  return JSON.parse(JSON.stringify(args));
}

/**
 * Execute JavaScript code inside Node's vm sandbox against test cases.
 */
async function runJavaScript({ sourceCode, functionName, testCases, timeLimit = 2000 }) {
  const results = [];
  let totalExecTime = 0;
  let maxMemoryMb = 0;
  let overallStatus = 'Accepted';

  // Validate syntax / compile first
  const wrappedModule = `
    ${sourceCode}
    if (typeof ${functionName} !== 'function') {
      throw new Error('Expected function "${functionName}" to be defined.');
    }
    __entryFn = ${functionName};
  `;

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const parsedArgs = JSON.parse(tc.input);
    const expected = JSON.parse(tc.expectedOutput);
    const isHidden = Boolean(tc.isHidden);

    const sandbox = {
      __entryFn: null,
      __args: cloneArgs(parsedArgs),
      __result: undefined,
      console: { log: () => {}, warn: () => {}, error: () => {} },
      Math,
      Array,
      Object,
      String,
      Number,
      Boolean,
      Set,
      Map,
      JSON,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
      Infinity,
      NaN,
    };

    const startMem = process.memoryUsage().heapUsed;
    const startTime = process.hrtime.bigint();

    try {
      const context = vm.createContext(sandbox);
      vm.runInContext(
        `${wrappedModule}\n__result = __entryFn(...__args);`,
        context,
        { timeout: timeLimit }
      );

      const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      const endMem = process.memoryUsage().heapUsed;
      const memMb = Math.max(0.1, Number(((endMem - startMem) / (1024 * 1024)).toFixed(2)));

      totalExecTime += elapsedMs;
      if (memMb > maxMemoryMb) maxMemoryMb = memMb;

      const actual = sandbox.__result;
      const passed = deepEqual(actual, expected);

      if (!passed && overallStatus === 'Accepted') {
        overallStatus = 'Wrong Answer';
      }

      results.push({
        testCaseIndex: i,
        isHidden,
        passed,
        input: isHidden ? '[Hidden]' : tc.displayInput || tc.input,
        expectedOutput: isHidden ? '[Hidden]' : JSON.stringify(expected),
        actualOutput: isHidden && passed ? '[Hidden]' : JSON.stringify(actual),
        error: '',
        executionTime: Number(elapsedMs.toFixed(2)),
      });
    } catch (err) {
      const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      totalExecTime += elapsedMs;

      let status = 'Runtime Error';
      if (err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' || /timed out/i.test(err.message)) {
        status = 'Time Limit Exceeded';
      } else if (err instanceof SyntaxError) {
        status = 'Compilation Error';
      }

      if (overallStatus === 'Accepted') {
        overallStatus = status;
      }

      results.push({
        testCaseIndex: i,
        isHidden,
        passed: false,
        input: isHidden ? '[Hidden]' : tc.displayInput || tc.input,
        expectedOutput: isHidden ? '[Hidden]' : JSON.stringify(expected),
        actualOutput: '',
        error: err.message || 'Execution failed',
        executionTime: Number(elapsedMs.toFixed(2)),
      });

      if (status === 'Compilation Error') {
        break;
      }
    }
  }

  return {
    status: overallStatus,
    testCaseResults: results,
    passedTestCases: results.filter((r) => r.passed).length,
    totalTestCases: testCases.length,
    executionTime: Number(totalExecTime.toFixed(2)),
    memoryUsed: Number((maxMemoryMb || 1.2).toFixed(2)),
  };
}

/**
 * Helper to spawn an external process with a strict timeout.
 */
function execProcess(command, args, options = {}) {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    let child;
    try {
      child = spawn(command, args, {
        cwd: options.cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (err) {
      return resolve({
        spawnError: err.message,
        code: -1,
        stdout: '',
        stderr: err.message,
        elapsedMs: 0,
        timedOut: false,
      });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.timeout || 3000);

    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      resolve({
        spawnError: err.message,
        code: -1,
        stdout,
        stderr: stderr || err.message,
        elapsedMs,
        timedOut,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      resolve({ code, stdout, stderr, elapsedMs, timedOut });
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

/**
 * Execute Python code via external python3/python interpreter if available on host.
 */
async function runPython({ sourceCode, functionName, testCases, timeLimit = 2000 }) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codearmada-py-'));
  const scriptPath = path.join(tempDir, 'runner.py');

  const runnerScript = `
import json, sys, time
${sourceCode}

def main():
    fn = globals().get("${functionName}")
    if fn is None or not callable(fn):
        print(json.dumps({"compileError": "Function '${functionName}' not found"}))
        return
    cases = json.loads(sys.stdin.read())
    results = []
    for idx, tc in enumerate(cases):
        args = json.loads(tc["input"])
        expected = json.loads(tc["expectedOutput"])
        t0 = time.perf_counter()
        try:
            actual = fn(*args)
            dt = (time.perf_counter() - t0) * 1000.0
            results.append({"index": idx, "actual": actual, "expected": expected, "time": round(dt, 2), "error": ""})
        except Exception as e:
            dt = (time.perf_counter() - t0) * 1000.0
            results.append({"index": idx, "actual": None, "expected": expected, "time": round(dt, 2), "error": str(e)})
    print(json.dumps({"results": results}))

if __name__ == "__main__":
    main()
`;

  try {
    await fs.writeFile(scriptPath, runnerScript, 'utf8');
    const payload = JSON.stringify(
      testCases.map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput }))
    );

    let res = await execProcess('python', [scriptPath], {
      cwd: tempDir,
      stdin: payload,
      timeout: timeLimit + 1500,
    });
    if (res.spawnError) {
      res = await execProcess('python3', [scriptPath], {
        cwd: tempDir,
        stdin: payload,
        timeout: timeLimit + 1500,
      });
    }

    if (res.spawnError || res.code !== 0) {
      const msg = res.spawnError
        ? `Python runtime is not available on this server (${res.spawnError}). Use JavaScript for native execution.`
        : res.stderr || 'Python execution error';
      return buildErrorSummary(testCases, res.timedOut ? 'Time Limit Exceeded' : 'Compilation Error', msg);
    }

    const parsed = JSON.parse(res.stdout.trim());
    if (parsed.compileError) {
      return buildErrorSummary(testCases, 'Compilation Error', parsed.compileError);
    }

    return formatExternalResults(testCases, parsed.results);
  } catch (err) {
    return buildErrorSummary(testCases, 'Runtime Error', err.message);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

function buildErrorSummary(testCases, status, message) {
  return {
    status,
    testCaseResults: testCases.map((tc, i) => ({
      testCaseIndex: i,
      isHidden: Boolean(tc.isHidden),
      passed: false,
      input: tc.isHidden ? '[Hidden]' : tc.displayInput || tc.input,
      expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
      actualOutput: '',
      error: message,
      executionTime: 0,
    })),
    passedTestCases: 0,
    totalTestCases: testCases.length,
    executionTime: 0,
    memoryUsed: 0,
  };
}

function formatExternalResults(testCases, rawResults) {
  let overallStatus = 'Accepted';
  let totalTime = 0;

  const testCaseResults = rawResults.map((r, i) => {
    const tc = testCases[i];
    const isHidden = Boolean(tc.isHidden);
    const passed = !r.error && deepEqual(r.actual, r.expected);
    totalTime += r.time || 0;

    if (r.error && overallStatus === 'Accepted') overallStatus = 'Runtime Error';
    else if (!passed && overallStatus === 'Accepted') overallStatus = 'Wrong Answer';

    return {
      testCaseIndex: i,
      isHidden,
      passed,
      input: isHidden ? '[Hidden]' : tc.displayInput || tc.input,
      expectedOutput: isHidden ? '[Hidden]' : JSON.stringify(r.expected),
      actualOutput: isHidden && passed ? '[Hidden]' : JSON.stringify(r.actual),
      error: r.error || '',
      executionTime: r.time || 0,
    };
  });

  return {
    status: overallStatus,
    testCaseResults,
    passedTestCases: testCaseResults.filter((r) => r.passed).length,
    totalTestCases: testCases.length,
    executionTime: Number(totalTime.toFixed(2)),
    memoryUsed: 8.5,
  };
}

/**
 * Main entry point to evaluate code in any supported language.
 */
async function evaluateSubmission({ language, sourceCode, problem, includeHidden = true }) {
  const visible = (problem.visibleTestCases || []).map((tc) => ({
    input: tc.input,
    expectedOutput: tc.expectedOutput,
    displayInput: tc.displayInput,
    isHidden: false,
  }));

  const hidden = includeHidden
    ? (problem.hiddenTestCases || []).map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        displayInput: tc.displayInput,
        isHidden: true,
      }))
    : [];

  const testCases = [...visible, ...hidden];

  if (language === 'javascript') {
    return runJavaScript({
      sourceCode,
      functionName: problem.functionName,
      testCases,
      timeLimit: problem.timeLimit || 2000,
    });
  }

  if (language === 'python') {
    return runPython({
      sourceCode,
      functionName: problem.functionName,
      testCases,
      timeLimit: problem.timeLimit || 2000,
    });
  }

  if (language === 'cpp' || language === 'java') {
    const label = language === 'cpp' ? 'C++ (g++)' : 'Java (javac/java)';
    return buildErrorSummary(
      testCases,
      'Compilation Error',
      `${label} compiler sandbox is not configured on this server. Please select JavaScript (native execution) or configure a ${label} worker.`
    );
  }

  return buildErrorSummary(testCases, 'Compilation Error', `Unsupported language: ${language}`);
}

module.exports = {
  evaluateSubmission,
  deepEqual,
};
