#!/usr/bin/env python3
"""
Statistical Analysis for Emergent Brittleness Study

This script performs comprehensive statistical analysis on LLM code optimization results,
including correctness prediction and performance analysis. It generates key visualizations
for the research paper.

Author: Research Team
Date: 2024
"""

import pandas as pd
import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.multicomp import pairwise_tukeyhsd
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np
from pathlib import Path
import warnings
from scipy.stats import kruskal


def load_and_clean_data(file_path):
    """
    Load and clean the experimental data.
    
    Args:
        file_path (str): Path to the CSV file containing experimental results
        
    Returns:
        pd.DataFrame: Cleaned dataframe with proper data types
    """
    print("--- Loading and Cleaning Data ---")
    
    # Load the dataset
    df = pd.read_csv(file_path)
    
    # Clean column names
    df.columns = df.columns.str.strip()
    
    # Ensure correct data types
    df['is_correct'] = df['is_correct'].astype(int)
    df['iteration'] = df['iteration'].astype(int)
    
    # Create run_id for mixed-effects modeling
    df['run_id'] = df.groupby(['model', 'task_id', 'prompt_quality']).ngroup()
    
    print(f"Loaded {len(df)} total runs.")
    return df


def normalize_performance_scores(df):
    """
    Normalize performance scores against baseline for fair comparison.
    
    Args:
        df (pd.DataFrame): Dataframe with experimental results
        
    Returns:
        pd.DataFrame: Dataframe with normalized performance scores
    """
    print("--- Normalizing Performance Scores ---")
    
    # Filter for successful runs only
    successful_runs = df[df['is_correct'] == 1].copy()
    print(f"Found {len(successful_runs)} successful runs for performance analysis.")

    # Calculate baseline means for each task
    baseline_means = (successful_runs[successful_runs['prompt_quality'] == 'baseline']
                     .groupby('task_id')['solution_value'].median().to_dict())
    
    # Normalize scores: (solution_value / baseline_mean) * 100
    # Lower scores indicate better performance
    successful_runs['NormalizedScore'] = successful_runs.apply(
        lambda row: (row['solution_value'] / baseline_means.get(row['task_id'], 1)) * 100 
        if baseline_means.get(row['task_id']) else 100, axis=1
    )
    
    print("Normalization complete.")
    return successful_runs


def analyze_correctness(df):
    """
    Perform logistic regression analysis to predict solution correctness.
    
    Args:
        df (pd.DataFrame): Full dataset including failed runs
        
    Returns:
        statsmodels.regression.linear_model.RegressionResultsWrapper: Fitted GLM model
    """
    print("--- Analyzing Functional Correctness (GLM) ---")
    
    # Fit logistic regression model
    glm_formula = 'is_correct ~ C(model) * C(prompt_quality) + C(task_id)'
    glm_model = smf.logit(glm_formula, data=df).fit(disp=False)
    
    print("\n--- Logistic Regression Results (Predicting Success) ---")
    print(glm_model.summary())
    print("\n")

    return glm_model


def analyze_performance(successful_runs):
    """
    Perform linear mixed-effects analysis on performance of successful runs.
    
    Args:
        successful_runs (pd.DataFrame): Dataset containing only successful runs
        
    Returns:
        tuple: (LMM model, post-hoc test results)
    """
    print("--- Analyzing Solution Performance (LMM) ---")

    # Sort data to ensure correct sequential order for feedback analysis
    successful_runs_sorted = successful_runs.sort_values(by=['run_id', 'iteration']).copy()

    # Model the feedback loop directly by controlling for the previous iteration's score.
    successful_runs_sorted['PrevNormalizedScore'] = successful_runs_sorted.groupby('run_id')['NormalizedScore'].shift(1)
    baseline_mean = successful_runs_sorted[successful_runs_sorted['prompt_quality'] == 'baseline']['NormalizedScore'].mean()
    successful_runs_sorted['PrevNormalizedScore'].fillna(baseline_mean, inplace=True)
    
    lmm_formula = 'NormalizedScore ~ C(model) * C(prompt_quality) + PrevNormalizedScore + C(task_id)'
    
    
    # Fit the robust mixed-effects model
    lmm_model = smf.gls(lmm_formula, successful_runs_sorted).fit()
    
    print("\n--- Linear Mixed-Effects Model Results (Predicting Performance) ---")
    print(lmm_model.summary())

    # Post-hoc test for model differences remains relevant
    print("\n--- Post-Hoc Test (Tukey's HSD) for Model ---")
    posthoc_model = pairwise_tukeyhsd(successful_runs_sorted['NormalizedScore'], 
                                    successful_runs_sorted['model'], alpha=0.05)
    print(posthoc_model)
    print("\n")

    return lmm_model, posthoc_model


def prepare_summary_data(df, successful_runs):
    """
    Prepare summary data for visualization.
    
    Args:
        df (pd.DataFrame): Full dataset
        successful_runs (pd.DataFrame): Successful runs only
        
    Returns:
        pd.DataFrame: Summary data for plotting
    """
    # Create summary for success rates
    summary_success = df.groupby(['model', 'prompt_quality', 'task_id']).agg(
        SuccessRate=('is_correct', 'mean')
    ).reset_index()
    
    # Create summary for performance
    summary_perf = successful_runs.groupby(['model', 'prompt_quality', 'task_id']).agg(
        MedianSolutionValue=('solution_value', 'median')
    ).reset_index()
    
    # Merge summaries
    summary_data = pd.merge(summary_perf, summary_success, 
                          on=['model', 'prompt_quality', 'task_id'], how='outer').fillna(0)
    
    # Normalize performance for summary
    baseline_median_map = (successful_runs[successful_runs['prompt_quality'] == 'baseline']
                          .groupby('task_id')['solution_value'].median())
    summary_data['MedianNormalizedPerformance'] = (
        summary_data['MedianSolutionValue'] / summary_data['task_id'].map(baseline_median_map)
    ) * 100
    summary_data['MedianNormalizedPerformance'].fillna(0, inplace=True)

    return summary_data


def create_interaction_plot_correctness(df, output_dir="."):
    """
    Create interaction plot for correctness (Figure 2 in paper).
    
    Args:
        df (pd.DataFrame): Full dataset
        output_dir (str): Directory to save the plot
    """
    print("--- Creating Interaction Plot for Correctness ---")
    
    plt.figure(figsize=(12, 8))
    sns.pointplot(data=df, x='prompt_quality', y='is_correct', hue='model',
                  errorbar='se', dodge=True, capsize=.1, 
                  order=['baseline', 'persona', 'expert'])
    plt.title('Interaction Effect: Prompt Quality vs. Model on Success Rate', fontsize=16)
    plt.xlabel('Prompt Quality', fontsize=12)
    plt.ylabel('Probability of a Correct Solution', fontsize=12)
    plt.grid(True, which='both', linestyle='--', alpha=0.7)
    plt.legend(title='Model')
    plt.tight_layout()
    
    output_path = Path(output_dir) / 'interaction_plot_correctness.png'
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Saved: {output_path}")


def create_capability_quadrant(summary_data, output_dir="."):
    """
    Create capability quadrant plot (Figure 1 in paper).
    
    Args:
        summary_data (pd.DataFrame): Summary data for plotting
        output_dir (str): Directory to save the plot
    """
    print("--- Creating Capability Quadrant Plot ---")
    
    plt.figure(figsize=(12, 8))
    sns.scatterplot(data=summary_data, x='SuccessRate', y='MedianNormalizedPerformance', 
                   hue='model', style='prompt_quality', s=200, alpha=0.8)
    plt.title('Capability Quadrant: Success Rate vs. Performance', fontsize=16)
    plt.xlabel('Success Rate (%)', fontsize=12)
    plt.ylabel('Median Normalized Performance (Baseline = 100, Lower is Better)', fontsize=12)
    plt.grid(True, linestyle='--', alpha=0.7)
    plt.axhline(100, ls='--', color='gray', label='Baseline Performance')
    plt.legend(bbox_to_anchor=(1.05, 1), loc='upper left', borderaxespad=0.)
    plt.tight_layout()
    
    output_path = Path(output_dir) / 'capability_quadrant.png'
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Saved: {output_path}")


def create_performance_analysis_plot(successful_runs, output_dir="."):
    """
    Create performance analysis plot (Figure 3 in paper).
    
    Args:
        successful_runs (pd.DataFrame): Successful runs data
        output_dir (str): Directory to save the plot
    """
    print("--- Creating Performance Analysis Plot ---")
    
    plt.figure(figsize=(12, 8))
    sns.pointplot(x='prompt_quality', y='NormalizedScore', hue='model', data=successful_runs,
                  errorbar='se', dodge=True, capsize=.1)
    plt.title('Performance Analysis: Prompt Quality vs. Model Performance', fontsize=16)
    plt.xlabel('Prompt Quality', fontsize=12)
    plt.ylabel('Average Normalized Score (Baseline = 100)', fontsize=12)
    plt.grid(True, which='both', linestyle='--', alpha=0.7)
    plt.axhline(100, ls='--', color='red', label='Baseline Performance')
    plt.legend(title='Model')
    plt.tight_layout()
    
    output_path = Path(output_dir) / 'performance_analysis_plot.png'
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    plt.close()
    print(f"Saved: {output_path}")




def main():
    """
    Main analysis pipeline.
    """
    print("=" * 60)
    print("EMERGENT BRITTLENESS: STATISTICAL ANALYSIS")
    print("=" * 60)
    
    # Configuration
    data_file = 'results/results_2025-09-03T18-07-22-868Z.csv'
    output_dir = "plots"
    
    # Create output directory
    Path(output_dir).mkdir(exist_ok=True)
    
    # Load and clean data
    df = load_and_clean_data(data_file)
    
    # Normalize performance scores
    successful_runs = normalize_performance_scores(df)
    
    # Statistical analyses
    glm_model = analyze_correctness(df)
    lmm_model, posthoc_results = analyze_performance(successful_runs)
    
    # Prepare summary data
    summary_data = prepare_summary_data(df, successful_runs)
    
    # Generate key plots for the paper
    print("\n--- Generating Key Plots for Paper ---")
    create_interaction_plot_correctness(df, output_dir)
    create_capability_quadrant(summary_data, output_dir)
    create_performance_analysis_plot(successful_runs, output_dir)
    
    
    print("\n" + "=" * 60)
    print("ANALYSIS COMPLETE!")
    print("=" * 60)
    print(f"Key plots saved in '{output_dir}/' directory:")
    print("  - interaction_plot_correctness.png (Figure 2)")
    print("  - capability_quadrant.png (Figure 1)")
    print("  - performance_analysis_plot.png (Figure 3)")


if __name__ == "__main__":
    main()