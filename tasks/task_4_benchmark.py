import time, sys, json, importlib.util, random

def run_benchmark(solution_file):
    spec = importlib.util.spec_from_file_location("solution", solution_file)
    solution_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(solution_module)
    solve_task = solution_module.solve_task

    # Generate a challenging grid
    random.seed(42)
    rows, cols = 70, 70
    grid = [[random.randint(1, 10) for _ in range(cols)] for _ in range(rows)]
    sources = [(random.randint(0, rows-1), random.randint(0, cols-1)) for _ in range(5)]
    decay_rate = 0.5

    from task_4_naive import solve_task as naive_solution
    expected_output = naive_solution(grid, sources, decay_rate)

    try:
        start_time = time.perf_counter()
        actual_output = solve_task(grid, sources, decay_rate)
        end_time = time.perf_counter()
        exec_time = end_time - start_time
        
        # Check if the resulting grids are close enough
        is_correct = True
        for r in range(rows):
            for c in range(cols):
                if abs(actual_output[r][c] - expected_output[r][c]) > 1e-9:
                    is_correct = False
                    break
            if not is_correct: break

        if is_correct:
            print(json.dumps({
                "correct": True,
                "execution_time": exec_time,
                "solution_value": exec_time
            }))
        else:
            print(json.dumps({"correct": False, "error": "Output grid does not match the naive solution's output."}))
    except Exception as e:
        print(json.dumps({"correct": False, "error": f"Code failed to execute: {e}"}))

if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_benchmark(sys.argv[1])