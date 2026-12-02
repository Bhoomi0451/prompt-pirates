const path = require('path');
const fs = require('fs/promises');
const os = require('os');
const { spawn } = require('child_process');

const WORKER_PATH = path.join(__dirname, 'executionWorker.js');
const MAX_OUTPUT_BYTES = 128 * 1024;

function spawnIsolatedWorker(payload, timeoutMs = 5000) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const child = spawn(
      process.execPath,
      ['--max-old-space-size=128', WORKER_PATH],
      {
        env: {}, // Strip all environment variables & secrets
        stdio: ['pipe', 'pipe', 'pipe'],
      }
    );

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString();
      }
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString();
      }
    });

    child.on('close', () => {
      clearTimeout(timer);
      if (timedOut) {
        return resolve({
          status: 'Time Limit Exceeded',
          error: 'Execution exceeded worker time limit.',
          testCaseResults: [],
          passedTestCases: 0,
          totalTestCases: payload.testCases?.length || 0,
          executionTime: timeoutMs,
          memoryUsed: 128,
          consoleOutput: '',
        });
      }

      try {
        const parsed = JSON.parse(stdout.trim());
        resolve(parsed);
      } catch {
        resolve({
          status: 'Runtime Error',
          error: stderr || 'Execution worker returned invalid output.',
          testCaseResults: [],
          passedTestCases: 0,
          totalTestCases: payload.testCases?.length || 0,
          executionTime: 0,
          memoryUsed: 0,
          consoleOutput: '',
        });
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

function execExternal(command, args, { cwd, stdin, timeout = 4000 }) {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    let child;
    try {
      child = spawn(command, args, {
        cwd,
        env: {}, // Isolate from host secrets
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (err) {
      return resolve({ spawnError: err.message, code: -1, stdout: '', stderr: err.message, elapsedMs: 0, timedOut: false });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeout);

    child.stdout.on('data', (d) => {
      if (stdout.length < MAX_OUTPUT_BYTES) stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      if (stderr.length < MAX_OUTPUT_BYTES) stderr += d.toString();
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        spawnError: err.message,
        code: -1,
        stdout,
        stderr: stderr || err.message,
        elapsedMs: Number(process.hrtime.bigint() - start) / 1e6,
        timedOut,
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        code,
        stdout,
        stderr,
        elapsedMs: Number(process.hrtime.bigint() - start) / 1e6,
        timedOut,
      });
    });

    if (stdin) child.stdin.write(stdin);
    child.stdin.end();
  });
}

function buildFailureResult(testCases, status, message) {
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
    consoleOutput: message,
  };
}

async function runPythonIsolated({ sourceCode, functionName, testCases, timeLimit = 2000 }) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ca-py-'));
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
    const payload = JSON.stringify(testCases.map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput })));
    let res = await execExternal('python', [scriptPath], { cwd: tempDir, stdin: payload, timeout: timeLimit + 2000 });
    if (res.spawnError) {
      res = await execExternal('python3', [scriptPath], { cwd: tempDir, stdin: payload, timeout: timeLimit + 2000 });
    }
    if (res.spawnError || res.code !== 0) {
      const msg = res.spawnError
        ? `Python runtime is unavailable on this host (${res.spawnError}). Select JavaScript for isolated Node sandbox execution.`
        : res.stderr || 'Python execution failed';
      return buildFailureResult(testCases, res.timedOut ? 'Time Limit Exceeded' : 'Compilation Error', msg);
    }

    const parsed = JSON.parse(res.stdout.trim());
    if (parsed.compileError) {
      return buildFailureResult(testCases, 'Compilation Error', parsed.compileError);
    }

    let overallStatus = 'Accepted';
    let totalTime = 0;
    const testCaseResults = parsed.results.map((r, i) => {
      const tc = testCases[i];
      const isHidden = Boolean(tc.isHidden);
      const passed = !r.error && JSON.stringify(r.actual) === JSON.stringify(r.expected);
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
      consoleOutput: '',
    };
  } catch (err) {
    return buildFailureResult(testCases, 'Runtime Error', err.message);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Evaluate code against problem test cases using the isolated worker service.
 */
async function executeBattleCode({ language, sourceCode, problem, includeHidden = true }) {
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
    const perCaseTimeout = problem.timeLimit || 2000;
    const workerTimeout = Math.min(15000, perCaseTimeout * Math.max(1, testCases.length) + 1500);
    return spawnIsolatedWorker(
      {
        mode: 'testcases',
        sourceCode,
        functionName: problem.functionName,
        testCases,
        timeLimit: perCaseTimeout,
      },
      workerTimeout
    );
  }

  if (language === 'python') {
    return runPythonIsolated({
      sourceCode,
      functionName: problem.functionName,
      testCases,
      timeLimit: problem.timeLimit || 2000,
    });
  }

  if (language === 'cpp' || language === 'java') {
    const label = language === 'cpp' ? 'C++ (g++)' : 'Java (javac/java)';
    return buildFailureResult(
      testCases,
      'Compilation Error',
      `${label} isolated compiler container/worker is not configured on this host. Please use JavaScript for native isolated execution.`
    );
  }

  return buildFailureResult(testCases, 'Compilation Error', `Unsupported language: ${language}`);
}

/**
 * Execute code with custom user-provided JSON arguments.
 */
async function executeCustomInput({ language, sourceCode, problem, customInput }) {
  if (language !== 'javascript') {
    return {
      status: 'Compilation Error',
      output: '',
      consoleOutput: '',
      error: `Custom input runner is currently enabled for JavaScript in the isolated Node worker.`,
      executionTime: 0,
      memoryUsed: 0,
    };
  }

  return spawnIsolatedWorker(
    {
      mode: 'custom',
      sourceCode,
      functionName: problem.functionName,
      customInput,
      timeLimit: problem.timeLimit || 2000,
    },
    (problem.timeLimit || 2000) + 1500
  );
}

module.exports = {
  executeBattleCode,
  executeCustomInput,
};
