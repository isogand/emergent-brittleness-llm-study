import time, sys, json, importlib.util, random

def run_benchmark(solution_file):
    spec = importlib.util.spec_from_file_location("solution", solution_file)
    solution_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(solution_module)
    solve_task = solution_module.solve_task

    # Generate a challenging graph
    random.seed(42)
    num_nodes = 500
    graph = {i: [] for i in range(num_nodes)}
    property_map = {i: random.random() > 0.1 for i in range(num_nodes)} # 10% unstable
    root_nodes = random.sample(range(num_nodes), 5)
    for i in range(num_nodes * 2):
        u, v = random.randint(0, num_nodes-1), random.randint(0, num_nodes-1)
        if u < v: # Ensure it's a DAG
            graph[u].append(v)
    
    from task_2_naive import solve_task as naive_solution
    expected_output = naive_solution(graph, root_nodes, property_map)

    try:
        start_time = time.perf_counter()
        actual_output = solve_task(graph, root_nodes, property_map)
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