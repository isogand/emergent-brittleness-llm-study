import time, sys, json, importlib.util, random

def run_benchmark(solution_file):
    spec = importlib.util.spec_from_file_location("solution", solution_file)
    solution_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(solution_module)
    solve_task = solution_module.solve_task

    # Generate a challenging set of intervals
    random.seed(42)
    num_intervals = 1500
    intervals = []
    for _ in range(num_intervals):
        start = random.randint(0, 10000)
        length = random.randint(1, 1000)
        intervals.append((start, start + length))

    from task_3_naive import solve_task as naive_solution
    expected_output = naive_solution(intervals)

    try:
        start_time = time.perf_counter()
        actual_output = solve_task(intervals)
        end_time = time.perf_counter()
        exec_time = end_time - start_time
        
        # Compare floats with a tolerance
        if abs(actual_output - expected_output) < 1e-9:
            print(json.dumps({
                "correct": True,
                "execution_time": exec_time,
                "solution_value": exec_time
            }))
        else:
            print(json.dumps({"correct": False, "error": "Output does not match the naive solution's output."}))
    except Exception as e:
        print(json.dumps({"correct": False, "error": f"Code failed to execute: {e}"}))

if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_benchmark(sys.argv[1])