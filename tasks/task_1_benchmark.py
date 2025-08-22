import time, sys, json, importlib.util, random

def run_benchmark(solution_file):
    spec = importlib.util.spec_from_file_location("solution", solution_file)
    solution_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(solution_module)
    solve_task = solution_module.solve_task

    # Generate a challenging set of events
    random.seed(42)
    num_events = 2000
    events = sorted([(i * 10 + random.randint(0, 5), random.randint(1, 100)) for i in range(num_events)])
    window_size = 1000
    threshold = 20

    # Use the naive solution as the ground truth for correctness
    from task_1_naive import solve_task as naive_solution
    expected_output = naive_solution(events, window_size, threshold)

    try:
        start_time = time.perf_counter()
        actual_output = solve_task(events, window_size, threshold)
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