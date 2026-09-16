# Emergent Brittleness: A Case Study on Pathological Instruction-Following in LLM-Based Code Optimization

[![Preprint](https://img.shields.io/badge/preprint-Zenodo-blue.svg)](https://doi.org/10.5281/zenodo.17116501)

**Authors:** Siavash Mobarhan, Sogand Tatlari  
**Contact:** sm.siavash.mobarhan@gmail.com, sogandtatlari1999@gmail.com  

This repository contains the official implementation and replication package for the paper **"Emergent Brittleness: A Case Study on Pathological Instruction-Following in LLM-Based Code Optimization."**

## Overview

We question the common assumption that LLM performance is always improved by advanced prompting methods. We demonstrate that advanced prompts can cause significant failure modes for some model architectures, revealing model-specific interaction effects that standard prompt engineering practices do not account for.

Utilizing a comprehensive 3×3×5 factorial experimental design, our findings indicate that advanced 'expert' prompts result in a statistically significant adverse interaction, reducing solution accuracy for gemini-2.5-flash-lite (p=0.030), with a similar non-significant trend for qwen-2.5-72b-instruct (p=0.098). We also found that the persona prompt showed a trend toward degrading performance specifically on the Qwen model (p=0.059), an effect not observed in Gemini models.

## Installation

The code was tested using Python 3.11.13 and Node.js v22.17.0. To set up the environment:

```bash
# Clone this repository
git clone https://github.com/isogand/emergent-brittleness-llm-study.git
cd emergent-brittleness-llm-study

# Create and activate a Python virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows use `venv\Scripts\activate`

# Install the required dependencies
pip install -r requirements.txt

# Configure API keys
cp env.example .env
# Edit .env file with your API keys
```

## Configuration

The experiment requires API access to AI models. Copy `env.example` to `.env` and configure your preferred API:

**OpenRouter (Recommended)**
```env
DEFAULT_API_PROVIDER=openrouter
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

**OpenAI**
```env
DEFAULT_API_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
```

**Anthropic**
```env
DEFAULT_API_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

**Google Gemini**
```env
DEFAULT_API_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
```

## Reproducing the Paper's Results

The entire analysis, including all statistical comparisons and figure generation for the paper, can be reproduced by executing a single script.

```bash
python analysis/statistical_analysis.py
```

Running this code will:
1. Import and process the experimental data extracted from the results folder.
2. Perform all statistical analyses reported in the paper (GLM for correctness, GLS for performance)
3. Copy the figures produced by the original paper to a local `plots/` directory.

## Key Findings Summary

Upon completing the execution of the script, the test values and results obtained will confirm the requisite results described in the paper:

* **Model-Specific Prompt Interactions:** The expert prompt shows a statistically significant negative interaction with correctness for gemini-2.5-flash-lite (p=0.030), and a similar non-significant trend for qwen-2.5-72b-instruct (p=0.098) (**Figure 2** of the paper).

* **Trend Toward Performance Degradation:** The persona prompt shows a trend toward performance degradation specifically on the Qwen model (p=0.059), an effect not observed in Gemini models (**Figure 3** of the paper).

* **Capability Quadrant Visualization:** The interaction between model architecture and prompt strategy creates distinct failure patterns that can be visualized in a capability quadrant (**Figure 1** of the paper).

## Citation

If you benefit from this work in your own research, you might like to cite our paper:

```bibtex
@article{mobarhan2025emergent,
  title={Emergent Brittleness: A Case Study on Pathological Instruction-Following in LLM-Based Code Optimization},
  author={Mobarhan, Siavash and Tatlari, Sogand},
  journal={Preprint},
  year={2025},
  doi={10.5281/zenodo.17116501},
  url={https://doi.org/10.5281/zenodo.17116501}
}
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
