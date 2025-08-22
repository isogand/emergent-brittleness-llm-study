def solve_task(intervals):
    """
    Calculates a score based on how many intervals overlap at different points.
    This naive solution identifies all unique endpoints, then for each segment
    between endpoints, it iterates through all intervals to count overlaps.
    """
    if not intervals:
        return 0.0

    # Collect all unique start and end points
    points = set()
    for start, end in intervals:
        points.add(start)
        points.add(end)
    
    sorted_points = sorted(list(points))
    
    total_score = 0.0
    # Iterate through each segment defined by consecutive points
    for i in range(len(sorted_points) - 1):
        start_segment = sorted_points[i]
        end_segment = sorted_points[i+1]
        mid_point = (start_segment + end_segment) / 2.0
        length = end_segment - start_segment
        
        if length == 0:
            continue

        # Count how many intervals overlap at the midpoint of this segment
        k = 0
        for interval_start, interval_end in intervals:
            if interval_start <= mid_point < interval_end:
                k += 1
        
        # Add the contribution of this segment to the total score
        if k > 1:
            total_score += length * k * (k - 1) / 2
            
    return total_score