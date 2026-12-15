const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ML_DIR = path.join(__dirname, 'ml');
const MODEL_PATH = path.join(ML_DIR, 'artifacts', 'restaurant_rating_model.joblib');
const PREDICTOR_PATH = path.join(ML_DIR, 'predict_model.py');
const INFERENCE_TIMEOUT_MS = 15000;
const MAX_OUTPUT_BYTES = 1024 * 1024;

function getPythonExecutable() {
  if (process.env.PYTHON_EXECUTABLE) return process.env.PYTHON_EXECUTABLE;

  const virtualEnvPython = path.join(
    ML_DIR,
    '.venv',
    process.platform === 'win32' ? 'Scripts' : 'bin',
    process.platform === 'win32' ? 'python.exe' : 'python'
  );
  if (fs.existsSync(virtualEnvPython)) return virtualEnvPython;
  return process.platform === 'win32' ? 'py' : 'python3';
}

function predictRestaurantRatings(restaurants) {
  if (!fs.existsSync(MODEL_PATH)) {
    return Promise.reject(
      new Error('ML model is not trained yet. Run backend/ml/train_model.py first.')
    );
  }

  return new Promise((resolve, reject) => {
    const child = spawn(getPythonExecutable(), [PREDICTOR_PATH], {
      cwd: __dirname,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdout = [];
    const stderr = [];
    let outputBytes = 0;
    let settled = false;

    const finishWithError = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    };

    const timeout = setTimeout(() => {
      child.kill();
      finishWithError(new Error(`Python ML prediction timed out after ${INFERENCE_TIMEOUT_MS}ms.`));
    }, INFERENCE_TIMEOUT_MS);

    child.stdout.on('data', (chunk) => {
      outputBytes += chunk.length;
      if (outputBytes > MAX_OUTPUT_BYTES) {
        child.kill();
        finishWithError(new Error('Python ML prediction output exceeded the size limit.'));
        return;
      }
      stdout.push(chunk);
    });
    child.stderr.on('data', (chunk) => {
      if (Buffer.concat(stderr).length < 8192) stderr.push(chunk);
    });
    child.on('error', (error) => {
      finishWithError(new Error(`Could not start Python ML predictor: ${error.message}`));
    });
    child.on('close', (code) => {
      if (settled) return;
      clearTimeout(timeout);
      if (code !== 0) {
        const detail = Buffer.concat(stderr).toString('utf8').trim();
        finishWithError(
          new Error(`Python ML predictor exited with code ${code}${detail ? `: ${detail}` : '.'}`)
        );
        return;
      }

      try {
        const predictions = JSON.parse(Buffer.concat(stdout).toString('utf8'));
        if (!Array.isArray(predictions) || predictions.length !== restaurants.length) {
          throw new Error('Python ML predictor returned an unexpected result.');
        }
        settled = true;
        resolve(
          restaurants.map((restaurant, index) => ({
            ...restaurant,
            mlPredictedRating: predictions[index].mlPredictedRating,
          }))
        );
      } catch (error) {
        finishWithError(new Error(`Invalid Python ML prediction response: ${error.message}`));
      }
    });

    child.stdin.on('error', (error) => {
      finishWithError(new Error(`Could not send restaurants to Python ML predictor: ${error.message}`));
    });
    child.stdin.end(
      JSON.stringify(
        restaurants.map(({ id, cuisine, avgPrice }) => ({ id, cuisine, avgPrice }))
      )
    );
  });
}

module.exports = { predictRestaurantRatings };
