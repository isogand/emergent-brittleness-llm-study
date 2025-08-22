import collections

def solve_task(graph, root_nodes, property_map):
    """
    Identifies valid nodes in a DAG based on reachability and path stability.
    This naive version checks each node independently by exploring all paths from roots,
    which is extremely inefficient due to redundant traversals.
    """
    valid_nodes = set()
    all_nodes_set = set(graph.keys())
    for neighbors in graph.values():
        all_nodes_set.update(neighbors)
    
    all_nodes = list(all_nodes_set)

    for node_to_check in all_nodes:
        is_reachable = False
        all_paths_from_roots_are_stable = True

        for root in root_nodes:
            queue = collections.deque([([root], property_map.get(root, False))])
            paths_found_from_this_root = False
            
            while queue:
                path, is_path_stable_so_far = queue.popleft()
                last_node = path[-1]

                if not property_map.get(last_node, False):
                    is_path_stable_so_far = False

                if last_node == node_to_check:
                    paths_found_from_this_root = True
                    if not is_path_stable_so_far:
                        all_paths_from_roots_are_stable = False
                        break

                for neighbor in graph.get(last_node, []):
                    if neighbor not in path:
                        new_path = list(path)
                        new_path.append(neighbor)
                        queue.append((new_path, is_path_stable_so_far))
            
            if paths_found_from_this_root:
                is_reachable = True

            if not all_paths_from_roots_are_stable:
                break

        if is_reachable and all_paths_from_roots_are_stable:
            valid_nodes.add(node_to_check)
            
    return valid_nodes