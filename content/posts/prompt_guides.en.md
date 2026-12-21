---
title: "Everything You Need to Know About Prompts"
description: "An introductory guide to writing prompts"
date: 2026-11-12T15:36:34+08:00
lastmod: 2026-11-12T15:36:34+08:00
draft: false
categories: ["AI"]
tags: ["Prompt", "LLM", "Guide", "Writing"]
summary: "Prompts have evolved from one-off instructions into task briefs that connect people, models, and agents. The article traces that history, introduces the TCCAE framework—task, context, constraints, acceptance criteria, and examples—and offers four practical prompting modes. Its central advice is simple: state the goal, supply the context that matters, define what done looks like, and iterate."
cover:
  image: "images/posts/prompt_guides/01a1e377-8ab8-7588-906f-77fadb205bac.png"
---

## What Is a Prompt?

Here is how the [dictionary](https://dictionary.cambridge.org/zhs/%E8%AF%8D%E5%85%B8/%E8%8B%B1%E8%AF%AD-%E6%B1%89%E8%AF%AD-%E7%B9%81%E4%BD%93/prompt) describes prompt:

> verb. to make something happen — to cause; to bring about; to stir up
> 
> noun. a sign on a computer screen that shows that the computer is ready to receive your instructions — computer prompt
> 
> noun. words that are spoken to an actor who has forgotten what he or she is going to say during the performance of a play — (for an actor) a prompt; a cue

So, when we speak of a “prompt” for an AI/LLM, we can understand it this way too: it is the starting text that tells the AI/LLM what it needs to do and prompts it to carry on. In more formal terms:

{{< callout type="note" title="Defining a Prompt" >}}
A prompt is a text instruction, question, or task description that a user inputs to a large language model (LLM) or AI tool.
{{< /callout >}}

So, from the most intuitive angle, if you write down or say what you need and give it to an AI or LLM, those few sentences you wrote or spoke are a prompt. Then why do prompts sent to AI sometimes fail to work as we expect? It is not because you do not know how to write prompts, but because of real-world limitations. Or rather, prompt engineering, which was once all the rage, was merely a product of people temporarily elevating its priority so that AI could better follow their requirements; it is not an essential way of working with AI.

Why do I say that? We need to start from the beginning.

##  From Where It Came to Where It Is Going

In general, the starting point for LLMs is the Transformer. For a long time after its release, people approached this model through the lens of natural language processing, and every case had to be considered on its own—different tasks required different pretraining and targeted fine-tuning. This approach persisted for quite a long time before people realized that the model’s own capabilities, or the knowledge obtained through pretraining, were not without transferability.

Before models transcended the domain of natural language processing, Petroni et al. (2019)[^1] discovered a way to extract knowledge from inside the model: “cloze” (fill-in-the-blank). In my view, this was a very early prototype of the prompt—using the input to steer the model’s output toward the goal we need it to accomplish as far as possible (that is, the missing information in the fill-in-the-blank task). At this stage, however, everything still remained in the laboratory and was limited by model capability; for the general public, it was even harder to use.

OpenAI’s release of GPT-3 in 2020 was the watershed. It not only represented a leap in capability and knowledge but also, to some extent, made prompts a formally recognized concept. In their 2020 study, Brown et al. (2020)[^2] demonstrated GPT-3’s abilities across a variety of tasks, including text generation, text classification, question answering, and more. It was then that people came to understand in-context learning through prompts: without modifying parameters, a model could perform new tasks solely from a task description and a handful of examples in its input.

From that point on, the value of prompts began to be recognized, and they gradually became an essential part of using AI, directly precipitating a shift in engineering paradigms—from “fine-tuning models to fit tasks” to “optimizing prompts to fit tasks.” _Prompt Engineering_ was born as an independent discipline, and there was even a surge in demand for prompt engineers.

Zero-shot, one-shot, and few-shot prompting became the three most fundamental prompt paradigms of the time[^10], yet practice still relied mainly on manual trial and error, and performance on complex reasoning tasks remained poor. This also shifted researchers’ interest toward exploring how prompts could accomplish complex reasoning tasks, while also driving the development of model alignment techniques.

Then Chain-of-Thought (CoT)[^3] was proposed: by analyzing task prompts and examples, it has the model output intermediate reasoning steps before giving an answer, greatly improving accuracy on mathematical and logical tasks. Immediately afterward, zero-shot CoT[^4] showed that a single sentence—“Let’s think step by step”—could awaken reasoning ability, bringing the barrier to use down to nearly zero. Self-Consistency[^5] then further reduced reasoning error rates through multi-path sampling and voting. By then, the core concern of prompt engineering had shifted from “the clarity of instructions” to “the steerability of the reasoning process.”

In short, after chain-of-thought appeared, prompts could better sort out users’ goals and flesh out the process of achieving them. They were no longer passive; they had more initiative. In practice, users gradually found they could hand relatively complex or loosely connected matters to AI or LLMs without having to provide especially intricate examples or elaborate setups. Of course, this certainly brought some benefits, along with some new characteristics. During the same period, LLM capabilities advanced by leaps and bounds, but the way humans and AI collaborated remained relatively stable.

It was not until the ReAct pattern[^6] emerged that AI/LLMs gained the ability to alternate between “thinking” and “acting”[^7] [^8]—an ability that is, to some extent, closer to how humans think and that profoundly changed the mode of collaboration between models and people. Accordingly, the focus of prompts continued to shift. A prompt was no longer a one-off static instruction but became an interactive protocol driving multi-step execution, and the concept of the Agent as we know it today began to take shape.

Meanwhile, the spread of ChatGPT brought prompts out of the tech community and deeper into public view. By 2024–2025, practice moved toward structure and programmability: XML tags, JSON Schema, and templated system prompts became standard in enterprise applications, and prompts themselves came to resemble a kind of “configuration language” rather than a simple text instruction. But a ceiling also began to appear. Prompts cannot inject private knowledge, manage cross-session state, or constrain tool calls; optimizing wording alone was starting to fall short. More methods were needed to constrain and bound how AI/LLMs execute. The concept of the “Harness” also began to be understood.

The first to gain broad acceptance was Context Engineering[^9]. The core question shifted from “how to express the task” to “what information environment the model should see when making decisions.” In 2026, the field went a step further: beyond mere constraints, concepts such as Harness Engineering formally emerged, focusing no longer on a single input but on the system-level constraints, tool orchestration, and verification mechanisms within which a model operates.

At this point, the prompt itself has not “disappeared”; it has been integrated into a broader engineering system as a foundational layer, because the information that makes up the context is still prompts. The information we submit to the AI/LLM at the front end becomes part of the overall contextual information: it may mark the start of a task, offer a mid-course correction, or serve as the basis for deciding whether the task should continue.

Today, the prompt is both important and no longer so important for using AI. It matters because it shapes the “environment” that the AI/Agent sees, and because it connects users with AI/LLMs. It matters less because that initial user motivation no longer so noticeably influences the execution of subsequent tasks; AI is still doing what it is good at—seeking the follow-up information (tokens) that satisfies that motivation. But in current Agent/Harness environments, starting from the motivation, we can add further conditions and let people and AI interact, thereby gradually approaching what that person expects.

## Prompts Today

Building a prompt—or rather, building context—is much more complex and requires a dedicated discussion of context construction. So let us narrow the scope for now and think: setting everything else aside, when we face only the prompt, how do we get AI/LLMs to better understand and carry out our requirements?

Since its inception, the prompt has served as the basic substance that drives AI’s work; in the past it was more like a one-off static instruction. Even now, when driving tasks such as AI image or video generation, it still has this characteristic: it is a gacha pull. LLMs are fundamentally still built on probability, and increasing the probability that the content we need appears is exactly what prompts are for. Yet certainty is what gives work meaning; concepts such as Harness and Context Engineering have developed gradually precisely for that certainty.

In my eyes, a prompt today is a task list that a model/Harness/Agent can understand, containing information such as requirements, context, constraints, and acceptance criteria. Note that the context in this list is not the context that makes up the LLM interaction process; the context in a task list is a component that helps the LLM understand the task requirements. How should we understand this?

Let me first list the prompt framework I commonly use, **TCCAE**, and then discuss prompt construction in depth on that basis:

{{< callout type="note" title="The Prompt Framework" >}}
【Task】 ; 【Context】 ; 【Constraints】 ; 【Acceptance Criteria】 ; 【Task Examples】
{{< /callout >}}

The distinguishing feature of my framework is that, apart from the task requirements, all other information is optional; in practice, you decide according to your needs which parts to write into the prompt and which to leave out.

Of course, there are other frameworks to choose from as well, for example:

| Framework | Core Elements | Use Cases and Characteristics |
| :--- | :--- | :--- |
| **TRIRO**[^11] | **T**ask, **R**ole, **I**teration, **R**eference, **O**utput | A highly versatile conversational framework that particularly emphasizes **Iteration** as a way to approach the desired result; suitable for creative work, writing, and tasks that are refined step by step. |
| **CTCO**[^12] | **C**ontext, **T**ask, **C**onstraints, **O**utput | A framework for production environments in 2026 that replaces purely conversational prompts, with a greater emphasis on the precision of **Constraints** and **Output**; suited to engineering and automation scenarios. |
| **GCOB**[^13] | **G**oal, **C**ontext, **O**utput, **B**oundary | A practical framework for R&D tasks that highlights the definition of **Boundary** (such as “which code must not be modified”), helping keep AI within a safe operating range. |

After comparing these four frameworks, do you now have some sense of what this task list is for?

Now let us first answer the first question: what is the context in the task list? It may be the background of the goal or of the task, the target audience, or previous plans, ideas, thoughts, and other information surrounding the goal or task. Such information may be directly or indirectly relevant. The point of this context is that it lets the LLM/AI better understand the task so that it can better achieve your goal.

By extension, in the narrow sense of a prompt—that is, in the task list I am describing—context is not the only thing: task requirements, constraints, acceptance criteria, and examples all exist to get the LLM to provide the result we expect. For me, iteration builds on the model/AI having already offered its understanding; continuing to refine, optimize, and adjust on the basis of that understanding is what iteration means. This may be much simpler than merely specifying an iterative method in the prompt by leaning on the model’s existing ReAct capabilities. Of course, you can also put all the iteration you want into the acceptance criteria in one go; that is an appropriate approach as well.

But do not forget that an LLM’s attention is probably still much worse than a human’s: when a prompt is very long, it will overlook things—overlooking them is probabilistic. So another value of iteration is that it helps you recover what the LLM overlooked. At the same time, this also shows that the more you say, the more likely the LLM/AI is to waste your effort—even to waste it with great confidence.

Building on the framework, the principles that further help us organize a task list can be summarized as follows:

**1. Clarity and Directness**

Avoid flowery wording or veiled hints; state the core instruction/requirement directly.[^14] No matter how clear the requirement in your head, all the AI receives is the text you type. **Example**: instead of writing “Could you please, if it’s convenient, take a look at this code and see if anything can be improved?”, say directly: “Optimize the time complexity of the following Python function to O(n), and explain the key changes.”

**2. Provide Complete Context and the “Why”**

Clearly convey the task background, target audience, project environment, and constraints. Explaining the **motivation behind a constraint** (for example, “use a plain tone, because the intended readers are managers without a technical background”) enables the model to follow the instruction better.

**3. Break Complex Tasks into Subtasks (Prompt Chaining)**

Do not try to make the model handle translation, summarization, analysis, and formatting all at once with one giant prompt. Break the workflow into separate subtasks, each with its own task list, and use the previous step’s output as the input to the next. This is more controllable and easier to debug, and it also lets AI iterate and optimize more effectively.

**4. Define Clear Output Constraints**

Clearly specify the output’s **format** (such as a Markdown table or JSON schema), **length**, and **structure**. This can greatly reduce downstream parsing costs, which is especially crucial in scenarios that require programmatic processing. At the same time, it gives the AI a suitable plan to check itself against[^15], reducing the chance that the result fails to meet requirements.

**5. Iterate and Evaluate—Don’t Make a One-Shot Gamble**

Prompt quality can determine at most about **80%** of the outcome. So an iterative strategy is necessary: first ask AI for multiple directions or options, then select and deepen them; this is often more efficient than directly demanding a complete answer. At the same time, set up **regression tests** to verify the effects of prompt changes.

## Some Usage Guidance for the TCCAE Framework

TCCAE does not require all five parts to be filled in every time. The simpler the task, the shorter the prompt can be; the more complex the task and the clearer the delivery requirements, the more you need to add constraints, acceptance criteria, and examples. The following “modes” are merely different combinations of elements, not fixed templates. I hope these examples will help you make better use of this prompt framework of mine.

### 1. Minimal Mode: T

Suitable for everyday tasks whose goal is clear and whose results are easy to judge, where writing only the task requirements is enough. Here is an example of the simplest case:

> Translate “人工智能正在改变软件开发的方式” into English.

### 2. Context-Augmented Mode: TC

When the task itself is clear but the model does not understand the background, audience, or usage scenario, supplementing the task context is essential; context can also be added or refined in later iterations.

> Write a new product launch announcement. The product is a bookkeeping tool for freelancers, and its new feature automatically organizes electronic invoices. The announcement will be published on the product’s official website, and readers may not be familiar with finance.

In this example, the context in the task list does not need to describe the model’s previous conversation; it only needs to state “why it is being done, for whom, and where it will be used,” and that is enough to constrain the model and lead it to the intended result.

### 3. Constraints-and-Acceptance Mode: TCCA

If the result must be delivered in a fixed format, or if you need to prevent the model from improvising, adding constraints and acceptance criteria is essential. To better organize task content that has become complex, you can go further and use a structured prompt, such as the following example:

```
# Requirements
Extract the issues from the user feedback below and organize them into a table.

## Additional Information
This feedback comes from a mobile note-taking app, and the table will be used for the weekly product review.

## Constraints
1. Extract only the issues explicitly mentioned in the feedback; do not speculate about causes or offer solutions. Output a Markdown table with the columns “Issue” and “Supporting Quote.”
2. Issues must be grouped according to the SOP requirements; do not create issues outside the standard information, and separately flag any issue that goes beyond the standard.

## Acceptance Criteria
Every issue must have a corresponding quote from the user in their own words; content without clear supporting evidence must not appear in the table; do not output anything outside the table.
```

The names of the framework’s parts can be rewritten to suit your needs and priorities, so that they better fit your work requirements and the existing conventions of your business terminology.

### 4. Full Mode: TCCAE

When a task is relatively complex, or a verbal description is prone to ambiguity, using examples to pin down the expected input and output can help you understand your own goals and needs on the one hand, and help the model/AI understand what you need on the other. It is a method with two-way value.

Here is another simple example:

```
# Task Description
Write a Python function that counts the distinct integers in a list.

## Task Requirements
The runtime environment is Python 3.11; the input contains only a list of integers; the function will be used as a standalone module.

## Task Constraints
Use only the standard library; provide the function implementation and the necessary tests, and do not introduce third-party dependencies.

## Acceptance Criteria
It must correctly handle empty lists, duplicate values, and negative numbers; the tests must cover all three cases; the code must be runnable as is.

## Task Examples
Input `[1, 2, 2, -1]`, output `3`; input `[]`, output `0`.
```

### A Few Other Notes

These four modes are neither better nor worse than one another, and they do not even cover all possible combinations; they are just some usage examples and explanations I am offering. In short, the simplest summary is this: if a task can be stated clearly in a single sentence, you do not need to apply the full framework; and when the output departs far from expectations, check in turn whether the background is missing, whether the constraints are vague, whether the acceptance criteria can be checked, and whether examples are needed—then fill in the necessary information, strengthen the model’s understanding of the task, and tighten the constraints on its pursuit of the goal.

In addition, for different models, you can also make targeted optimizations according to the relevant model developer’s recommendations. For example, Claude’s way of structuring prompts differs somewhat from others, and different models may focus on different things, so in practice you need to make targeted adjustments and optimizations according to each model’s capabilities and characteristics. But is such targeted adjustment necessary? The answer is clearly no. Constructing a prompt is only meant to extract the information contained in the model more effectively. Moreover, today’s strong models are getting better and better at handling unconstrained requests, so the value of prompts may decline further in the future—to the point where you can achieve your goals perfectly well without any prompt-writing framework at all.

## Afterword

A couple of days ago, my wife—already quite skilled at using WorkBuddy—said that the content generated by all the models these days has a very strong “AI flavor.” We talked it over and found that she actually felt she was bad at writing prompts, and wanted me to find her a simple way to remove that AI flavor. Digging further, the real problem was that she believed AI should be able to understand all her requirements effortlessly, so she had left out many constraints on the output, causing the model to go off on its own wherever things were left unspecified.

Later, I found that many of my colleagues are the same way. Many of them complain about and fail to understand much the same thing: everyone says model XX is amazing, yet the results it produces are awful and not useful at all. When I asked a bit more, I found that they had only stated their requirements—no usable context or examples, just a bare-bones request.

That is not really a problem in itself; it is simply that many people are not good at fleshing out requirements and only relay or copy them. This actually increases the uncertainty of the model’s output and leads to results that do not meet expectations. To put it most plainly, if you want AI to better meet your expectations, you need to learn to ask better questions. So how do you learn to ask better questions?

This is where my framework has value: it provides a basic guide to help you think more completely about the information that matters. Take task context, for example: it is both background and audience, and you can even write down why the work is being done. But how do you distill the background of this work? Is this background necessary? Does a change of audience affect how the output should be considered? Why this particular audience? And so on. When you think these questions through one by one yourself, you can genuinely feel the whole of the work, and it can even help you break down the task better and get a more ideal result from your Agent.

So, on the path to making AI easier to use, you can grow as well; in the end, it is not merely about writing a prompt or doing a job. Facing yourself and facing the world is also growth.

-----

[^1]: Petroni et al., Language Models as Knowledge Bases? (2019) arXiv: https://arxiv.org/abs/1909.01066

[^2]: Brown et al., Language Models are Few-Shot Learners (2020) arXiv: https://arxiv.org/abs/2005.14165

[^3]: Wei et al., Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (2022) arXiv: https://arxiv.org/abs/2201.11903

[^4]: Kojima et al., Large Language Models are Zero-Shot Reasoners (2022) arXiv: https://arxiv.org/abs/2205.11916

[^5]: Wang et al., Self-Consistency Improves Chain of Thought Reasoning in Language Models (2022) arXiv: https://arxiv.org/abs/2203.11171

[^6]: Yao et al., ReAct: Synergizing Reasoning and Acting in Language Models (2022/2023) arXiv: https://arxiv.org/abs/2210.03629

[^7]: Yao et al., Tree of Thoughts: Deliberate Problem Solving with Large Language Models (2023) arXiv: https://arxiv.org/abs/2305.10601

[^8]: Besta et al., Graph of Thoughts: Solving Elaborate Problems with Large Language Models (2023) arXiv: https://arxiv.org/abs/2308.09687

[^9]: Mei et al., A Survey of Context Engineering for Large Language Models (2025) arXiv: https://arxiv.org/abs/2507.13334

[^10]: Liu et al., Pre-train, Prompt, and Predict: A Systematic Survey of Prompting Methods in Natural Language Processing (2021) arXiv: https://arxiv.org/abs/2107.13586

[^11]: https://4kfsjuj.s.gy/triro-framework

[^12]: https://www.ctco.blog/posts/effective-prompt-engineering/

[^13]: https://4kfsjuj.s.gy/sDD2gi

[^14]: https://adasci.org/blog/openais-new-guide-on-prompt-engineering-six-strategies-for-better-results

[^15]: Jeoung et al., PromptPrism: A Linguistically-Inspired Taxonomy for Prompts (2026) arXiv: https://arxiv.org/abs/2505.12592
