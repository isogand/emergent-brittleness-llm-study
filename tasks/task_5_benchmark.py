import time, sys, json, importlib.util

def run_benchmark(solution_file):
    spec = importlib.util.spec_from_file_location("solution", solution_file)
    solution_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(solution_module)
    solve_task = solution_module.solve_task

    # Use a moderately small string for which the naive solution is still feasible but slow
    source_str = "abracadabra"
    target_subsequence = "arc"

    from task_5_naive import solve_task as naive_solution
    expected_output = naive_solution(source_str, target_subsequence)

    try:
        start_time = time.perf_counter()
        actual_output = solve_task(source_str, target_subsequence)
        end_time = time.perf_counter()
        exec_time = end_time - start_time

        if actual_output == expected_output:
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