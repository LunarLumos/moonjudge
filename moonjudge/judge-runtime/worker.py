import json
import subprocess
import time
import redis
import signal
import sys

redis_client = redis.from_url("redis://redis:6379/0", decode_responses=True)

def execute_code(code, language, test_cases, time_limit, memory_limit):
    if language != "python":
        return {"status": "COMPILATION_ERROR", "message": "Only Python supported"}
    
    results = []
    for test_case in test_cases:
        try:
            process = subprocess.Popen(
                ["python", "-c", code],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=time_limit
            )
            
            stdout, stderr = process.communicate(input=test_case.get("input", ""), timeout=time_limit)
            
            if process.returncode != 0:
                return {"status": "RUNTIME_ERROR", "message": stderr}
            
            expected = test_case.get("expected_output", "").strip()
            actual = stdout.strip()
            
            results.append({
                "passed": expected == actual,
                "expected": expected,
                "actual": actual
            })
        except subprocess.TimeoutExpired:
            process.kill()
            return {"status": "TIME_LIMIT_EXCEEDED", "message": f"Execution exceeded {time_limit}s"}
        except Exception as e:
            return {"status": "RUNTIME_ERROR", "message": str(e)}
    
    passed = all(r["passed"] for r in results)
    return {
        "status": "ACCEPTED" if passed else "WRONG_ANSWER",
        "results": results,
        "test_cases_passed": sum(1 for r in results if r["passed"]),
        "test_cases_total": len(results)
    }

def process_submissions():
    while True:
        try:
            job_data = redis_client.lpop("judge_queue")
            if job_data:
                job = json.loads(job_data)
                result = execute_code(
                    job["code"],
                    job["language"],
                    job["test_cases"],
                    job["time_limit"],
                    job["memory_limit"]
                )
                redis_client.setex(f"submission:{job['submission_id']}", 3600, json.dumps(result))
            else:
                time.sleep(1)
        except Exception as e:
            print(f"Error: {e}")
            time.sleep(1)

def signal_handler(sig, frame):
    print("Judge worker shutting down...")
    sys.exit(0)

signal.signal(signal.SIGINT, signal_handler)
signal.signal(signal.SIGTERM, signal_handler)

if __name__ == "__main__":
    print("Judge worker started")
    process_submissions()
