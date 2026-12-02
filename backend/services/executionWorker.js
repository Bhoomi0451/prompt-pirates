/**
 * Standalone isolated execution worker.
 * Spawned as a separate child process with empty environment (`env: {}`) and
 * `--max-old-space-size=128` so untrusted user code never executes inside Express.js.
 */
const vm = require('vm');

const MAX_CONSOLE_BYTES = 8192;

function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return a === b;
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
    return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

function createSafeSandbox(args, logs) {
  const pushLog = (...items) => {
    const line = items
      .map((item) => {
        try {
          return typeof item === 'string' ? item : JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .join(' ');
    const currentLen = logs.join('\n').length;
    if (currentLen < MAX_CONSOLE_BYTES) {
      logs.push(line.slice(0, MAX_CONSOLE_BYTES - currentLen));
    }
  };

  return {
    __entryFn: null,
    __args: JSON.parse(JSON.stringify(args)),
    __result: undefined,
    console: { log: pushLog, warn: pushLog, info: pushLog, error: pushLog },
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
    Date,
    RegExp,
  };
}

function runTestCases({ sourceCode, functionName, testCases, timeLimit = 2000 }) {
  const results = [];
  const allLogs = [];
  let totalExecTime = 0;
  let maxMemoryMb = 0;
  let overallStatus = 'Accepted';

  const wrappedModule = `
    'use strict';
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
    const caseLogs = [];

    const sandbox = createSafeSandbox(parsedArgs, caseLogs);
    const startMem = process.memoryUsage().heapUsed;
    const startTime = process.hrtime.bigint();

    try {
      const context = vm.createContext(sandbox);
      vm.runInContext(`${wrappedModule}\n__result = __entryFn(...__args);`, context, {
        timeout: timeLimit,
      });

      const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      const endMem = process.memoryUsage().heapUsed;
      const memMb = Math.max(0.2, Number(((endMem - startMem) / (1024 * 1024)).toFixed(2)));

      totalExecTime += elapsedMs;
      if (memMb > maxMemoryMb) maxMemoryMb = memMb;

      if (caseLogs.length > 0 && !isHidden) {
        allLogs.push(`[Case #${i + 1}] ${caseLogs.join('\n')}`);
      }

      const actual = sandbox.__result;
      const passed = deepEqual(actual, expected);
      if (!passed && overallStatus === 'Accepted') overallStatus = 'Wrong Answer';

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

      if (overallStatus === 'Accepted') overallStatus = status;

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

      if (status === 'Compilation Error') break;
    }
  }

  return {
    status: overallStatus,
    testCaseResults: results,
    passedTestCases: results.filter((r) => r.passed).length,
    totalTestCases: testCases.length,
    executionTime: Number(totalExecTime.toFixed(2)),
    memoryUsed: Number((maxMemoryMb || 1.2).toFixed(2)),
    consoleOutput: allLogs.join('\n').slice(0, MAX_CONSOLE_BYTES),
  };
}

function runCustom({ sourceCode, functionName, customInput, timeLimit = 2000 }) {
  let parsedArgs;
  try {
    const trimmed = String(customInput || '').trim();
    parsedArgs = trimmed ? JSON.parse(trimmed) : [];
    if (!Array.isArray(parsedArgs)) {
      parsedArgs = [parsedArgs];
    }
  } catch {
    return {
      status: 'Runtime Error',
      output: '',
      consoleOutput: '',
      error: 'Custom input must be a valid JSON array of function arguments, e.g. [[2,7,11,15], 9]',
      executionTime: 0,
      memoryUsed: 0,
    };
  }

  const logs = [];
  const sandbox = createSafeSandbox(parsedArgs, logs);
  const startMem = process.memoryUsage().heapUsed;
  const startTime = process.hrtime.bigint();

  try {
    const context = vm.createContext(sandbox);
    vm.runInContext(
      `
      'use strict';
      ${sourceCode}
      if (typeof ${functionName} !== 'function') {
        throw new Error('Expected function "${functionName}" to be defined.');
      }
      __result = ${functionName}(...__args);
      `,
      context,
      { timeout: timeLimit }
    );

    const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    const endMem = process.memoryUsage().heapUsed;
    const memMb = Math.max(0.2, Number(((endMem - startMem) / (1024 * 1024)).toFixed(2)));

    return {
      status: 'Executed',
      output: JSON.stringify(sandbox.__result),
      consoleOutput: logs.join('\n').slice(0, MAX_CONSOLE_BYTES),
      error: '',
      executionTime: Number(elapsedMs.toFixed(2)),
      memoryUsed: memMb,
    };
  } catch (err) {
    const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    let status = 'Runtime Error';
    if (err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' || /timed out/i.test(err.message)) {
      status = 'Time Limit Exceeded';
    } else if (err instanceof SyntaxError) {
      status = 'Compilation Error';
    }

    return {
      status,
      output: '',
      consoleOutput: logs.join('\n').slice(0, MAX_CONSOLE_BYTES),
      error: err.message || 'Execution failed',
      executionTime: Number(elapsedMs.toFixed(2)),
      memoryUsed: 0.5,
    };
  }
}

// Read JSON payload from stdin and write JSON response to stdout
let rawInput = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  rawInput += chunk;
});
process.stdin.on('end', () => {
  try {
    const payload = JSON.parse(rawInput);
    const result =
      payload.mode === 'custom' ? runCustom(payload) : runTestCases(payload);
    process.stdout.write(JSON.stringify(result));
    process.exit(0);
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        status: 'Runtime Error',
        error: err.message || 'Worker failure',
        testCaseResults: [],
        passedTestCases: 0,
        totalTestCases: 0,
        executionTime: 0,
        memoryUsed: 0,
      })
    );
    process.exit(1);
  }
});
