import json
import subprocess
import time
import redis
import os
import tempfile
import shutil
from config import REDIS_URL, JUDGE_TIME_LIMIT, JUDGE_MEMORY_LIMIT

redis_client = redis.from_url(REDIS_URL, decode_responses=True)

def compile_code(code, language, tmpdir):
    """Compile C/C++ code and return executable path or error"""
    if language == "cpp":
        source_file = os.path.join(tmpdir, "solution.cpp")
        executable = os.path.join(tmpdir, "solution")
    elif language == "c":
        source_file = os.path.join(tmpdir, "solution.c")
        executable = os.path.join(tmpdir, "solution")
    else:
        return None, f"Unsupported language: {language}"
    
    # Write source code to file
    with open(source_file, "w") as f:
        f.write(code)
    
    # Compile
    try:
        if language == "cpp":
            compile_cmd = ["g++", "-o", executable, source_file, "-std=c++17", "-Wall"]
        else:  # c
            compile_cmd = ["gcc", "-o", executable, source_file, "-std=c99", "-Wall"]
        
        result = subprocess.run(compile_cmd, capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return None, result.stderr
        
        return executable, None
    except subprocess.TimeoutExpired:
        return None, "Compilation timeout"
    except Exception as e:
        return None, str(e)

def execute_code(code, language, test_cases, time_limit, memory_limit):
    if language not in ["c", "cpp"]:
        return {"status": "COMPILATION_ERROR", "message": f"Only C/C++ supported, got {language}"}
    
    tmpdir = tempfile.mkdtemp()
    try:
        # Compile code
        executable, error = compile_code(code, language, tmpdir)
        if error:
            return {"status": "COMPILATION_ERROR", "message": error}
        
        results = []
        for test_case in test_cases:
            try:
                process = subprocess.Popen(
                    [executable],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True
                )
                
                try:
                    stdout, stderr = process.communicate(input=test_case.get("input", ""), timeout=time_limit)
                except subprocess.TimeoutExpired:
                    process.kill()
                    return {"status": "TIME_LIMIT_EXCEEDED", "message": f"Execution exceeded {time_limit}s"}
                
                if process.returncode != 0 and stderr:
                    return {"status": "RUNTIME_ERROR", "message": stderr}
                
                expected = test_case.get("expected_output", "").strip()
                actual = stdout.strip()
                
                results.append({
                    "passed": expected == actual,
                    "expected": expected,
                    "actual": actual
                })
            except subprocess.TimeoutExpired:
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
    finally:
        # Clean up temp directory
        shutil.rmtree(tmpdir, ignore_errors=True)

def process_submissions():
    while True:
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

if __name__ == "__main__":
    process_submissions()
