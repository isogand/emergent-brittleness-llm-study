def solve_task(grid, sources, decay_rate):
    """
    Simulates resource propagation on a grid using an iterative relaxation method.
    This naive implementation repeatedly iterates over all cells, updating their
    resource levels based on their neighbors until no more changes occur.
    """
    rows = len(grid)
    cols = len(grid[0])
    resource_grid = [[0.0] * cols for _ in range(rows)]

    for r_s, c_s in sources:
        resource_grid[r_s][c_s] = 1000.0

    # Iteratively relax edges until the resource values stabilize
    for _ in range(rows * cols):
        changed = False
        for r in range(rows):
            for c in range(cols):
                current_resource = resource_grid[r][c]
                
                max_influx_from_neighbors = 0.0
                # Check all four neighbors
                for dr, dc in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
                    nr, nc = r + dr, c + dc
                    
                    if 0 <= nr < rows and 0 <= nc < cols:
                        neighbor_resource = resource_grid[nr][nc]
                        cost_of_current_cell = grid[r][c]
                        
                        influx = neighbor_resource - cost_of_current_cell - decay_rate
                        max_influx_from_neighbors = max(max_influx_from_neighbors, influx)

                new_resource = max(current_resource, max_influx_from_neighbors)
                
                if new_resource > resource_grid[r][c]:
                    resource_grid[r][c] = new_resource
                    changed = True
        
        if not changed:
            break
            
    return resource_grid