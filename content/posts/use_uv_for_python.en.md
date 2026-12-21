---
title: "Managing Python with uv"
description: "An introduction to uv for data analysts: from installing Python to managing projects."
date: 2025-12-04T17:42:43+08:00
lastmod: 2025-12-04T17:43:03+08:00
draft: false
categories: ["Notes"]
tags: ["Python", "uv", "Packaging", "Data Analysis"]
summary: "Beginning with a colleague copying sensitive data into a web tool, this post explains how uv unifies Python versions, virtual environments, and dependency management in a single tool, then offers getting-started steps for a local data analysis workflow."
showToc: false
---

Last Wednesday afternoon, the office was so quiet that only the low hum of the air conditioner could be heard. As I passed Xiao Wang's desk, I saw her copying data from an Excel spreadsheet into a dialog box in her browser, column by column. The dialog had a very simple interface: one input field and a few action buttons below it. She selected, copied, and pasted, then pressed Enter, and analysis conclusions immediately began scrolling onto the screen.

I stopped and took a look. The spreadsheet's title read “Q3 Customer Details,” and it contained the company's most sensitive batch of customer data.

She looked up, noticed that I was watching, and gave a slightly embarrassed smile. “This tool's analysis is pretty accurate,” she said. “It's much faster than making pivot tables myself.”

I didn't say anything, only nodded, and walked back to my seat. Sitting in my chair, I looked at the terminal window on my screen, where a Python script I had written locally was running. For me, the same data was just a single command away. But I completely understood why she did that. PowerShell, terminals, Python environment setup—to her, those words were probably about the same as some kind of ancient witchcraft.

It wasn't that she wasn't smart enough. On the contrary, she was a very intelligent data analyst. It was just that this industry had a huge gulf dividing the people who could use code to work with data from those who couldn't, splitting them into two worlds. And the bridge across that gulf had always been built narrow and steep.

When many people think about running Python locally, a series of nightmarish images immediately comes to mind: downloading a Python installer, ticking a bunch of options they don't understand, and discovering after installation that pip can't be found—or that after installing a package, project A works but project B crashes. Then you search for tutorials, and they tell you that you need a virtual environment. So you start learning venv, conda, and pyenv, each tool with its own vocabulary, each claiming to be the best.

I had once wandered through that same maze for a long time, too. I remember that my first attempt to set up a stable Python development environment took two full afternoons. That evening, facing a screen full of error messages, I had a strong urge to throw my computer out the window. I still remember that feeling of defeat.

So when all kinds of AI data analysis tools came along later and everyone rushed to try them, I understood completely. You don't need to install anything—you just open a browser and can use them, and the results are truly stunning. You throw your data in, and it can not only analyze it, but also draw charts and write conclusions, ten times faster than you could do it yourself.

But that is exactly where the problem lies.

Your data leaves your computer. It travels through the network cable to some server whose location you have no idea about. Those customers' names, contact details, and transaction amounts are stored, processed, and used to train models in some distant data center. Between you and that server lie countless stages, none of which you control. The contract may contain privacy protection clauses, but once data leaves your local machine, it no longer belongs entirely to you.

This isn't to say that those AI tools are untrustworthy. It's just that, when you handle sensitive data, you always need to keep that in mind.

I kept wondering whether there was a way for people like Xiao Wang to run Python locally and work with their own data without having to go through the torment I endured during those two afternoons back then.

That was, until I came across uv.

When I first heard about uv, I was actually a little skeptical. Another Python package manager? There were already plenty of tools in this field—did we really need another one? Still, I gave it a try. And the result, how should I put it, was a little unexpected.

uv was made by the team at Astral, the same team that made ruff, the lightning-fast Python code formatter. But uv's goals are much bigger than ruff's. In a nutshell, it aims to take care of all the headaches of a Python environment with a single tool.

Installing uv is almost unreal in its simplicity. You open PowerShell on Windows, copy a single command, paste it in, and press Enter. A dozen or so seconds later, it's installed. There is no installer wizard with checkboxes, no pop-up asking you to configure environment variables; it quietly takes care of everything itself. The command looks like this: `irm https://astral.sh/uv/install.ps1 | iex` [^1]. You don't even need to know exactly what it does; it's like one of those one-click installation scripts that quietly sorts everything out behind the scenes.

The first time I demonstrated this to a colleague, she watched the black terminal window as a few lines of white text flashed by, and then everything went quiet. “Is that it?” she asked. “Yes,” I said. “That's it.” She looked taken aback for a moment, then said, “That was much faster than I expected.”

I saw that reaction many more times afterward. People had always imagined setting up a development environment as a long, painful process. But uv completely shattered that impression.

Once uv is installed, you can have it install Python itself for you. You only need to type `uv python install 3.12`, and it downloads the latest release of Python 3.12 into a directory that it manages. You don't need to search the official Python website for a download link or worry about whether another version of Python already installed on your computer will conflict. It's like a very capable butler, sorting every version of Python neatly into place so you can call on whichever you need at any time.

Then there are projects. In the past, if you wanted to create an isolated Python environment for a new data analysis project, you needed to learn venv and memorize a long list of commands. Now you just go into your project folder and type `uv init`, and uv creates a `pyproject.toml` file for you—the standard configuration file for a modern Python project. Then you type `uv add pandas`, and it installs the pandas data analysis library into your project while writing the dependency into that configuration file.

If you want to run a Python script, say `analysis.py`, you don't need to activate any virtual environment first; just type `uv run analysis.py`. uv automatically detects your project dependencies. If anything is missing, it will install it for you, then execute the script. It's like having a smart car: you don't need to know how the engine starts; you get in, press the start button, and away it goes.

The thing I liked best about uv was its speed. It is written in Rust, and it installs packages far, far faster than pip. Installing a typical data analysis setup with `pip install` used to take several minutes—you could go pour a glass of water and come back to find it still unfinished. With uv, it is basically a matter of seconds. You only need to use it once to feel the difference in speed.

At this point, I have one complaint to air. uv is not without its flaws. Its documentation, frankly, is sometimes not detailed enough. When you run into edge cases, you may have to dig through its GitHub issues to find an answer. And although its commands are simple, if you have no concept of Python environments at all, you'll still be a little lost at first. For example, you might ask: Where exactly does the Python it installs go? Can I just type python directly in the terminal? These questions really do take some time to get used to.

But once you get past that initial adjustment period, the road ahead is very smooth.

Now, when I help colleagues set up a local data analysis environment, it's basically a standard procedure. Open PowerShell, install uv with one command, then run `uv python install 3.12`, initialize the project with `uv init`, and run `uv add pandas numpy matplotlib jupyter`. The whole process, from a blank computer to a local environment that can run Jupyter Notebook, takes about ten minutes. Most of those ten minutes are spent downloading packages; the operations you need to perform are really just those few commands.

Jupyter Notebook is a very common interactive programming environment in data analysis. You can write code, run code, and view results in a browser, which is very intuitive. Installing Jupyter used to be a troublesome affair, and the various dependencies were easy to get mixed up. Now, with uv, you only need to run uv add jupyter, then `uv run jupyter notebook`, and a page will open in your local browser, where you can start writing code for your analysis.

Imagine this scenario. You have a dataset, and you no longer need to copy and paste it into a dialog box on a webpage. You open Jupyter Notebook locally, load the data, clean it with pandas, and make charts with matplotlib—all on your own computer. No data leaves your local hard drive. You can even disconnect from the network and keep working.

Sometimes I open my laptop on a high-speed train with no network connection and still analyze data just fine. It feels as if I have a little world entirely to myself.

That sense of control is something that is very difficult to experience with cloud tools.

Moreover, once you master this ability to work locally, you'll find that you are actually more efficient. AI tools can quickly give you a conclusion, but their process is opaque. You don't know how they arrived at that result; they might have used the wrong metric or misunderstood the meaning of a field, and you would find it hard to notice. When you write code and do the analysis locally yourself, however, you are in control of every step. Which data you cleaned, what statistical methods you used, what kind of charts you drew—everything is perfectly clear. This is not only a matter of data security, but even more a matter of analytical quality.

Of course, I'm not saying everyone should immediately abandon AI tools and turn entirely to local code. That would be too extreme. AI tools are still very valuable in certain scenarios, such as when you want to quickly explore a dataset, or when you need some inspiration and direction. I think the ideal state is one in which you have a choice. Depending on how sensitive the data is and how complex the task is, you can decide whether to handle it locally or use cloud tools. And what uv does is lower the barrier to the local option to an unprecedented level.

As I write this, I suddenly recall my first experience doing data analysis with Python. It was many years ago, during some project, when I needed to analyze a batch of data totaling 4 GB. To be honest, I could write code back then—Haskell, R, and Fortran were all in my toolbox. But faced with that 4 GB of data, no matter what I tried, I couldn't quickly write the analysis logic I wanted in Haskell. R could do it, but it was so slow that I wondered whether my computer was broken. Fortran was okay too, but not good for plotting; at one point I even used Excel to work on the data and then PowerPoint to draw those charts. I kept struggling with it for a long time and nearly drove myself mad.

Eventually, a classmate couldn't stand watching me struggle anymore and said, “Stop banging your head against R like this and try Python.” I thought about it, figured it was worth a try, and began learning in a stumbling way. Using the most straightforward logic, I wrote a pile of code that was anything but elegant, but when I ran it, it actually completed the analysis in just a few minutes and produced the results I needed. I was genuinely excited at that moment; I still remember that sudden feeling of liberation. That was also when I first experienced for myself just how much easier Python was than R for handling data of this size.

I later spent a great deal of time learning Python further. But looking back now, if there had been a tool like uv back then, perhaps I wouldn't have been held back by environment setup for so long while learning Python. Sometimes the barrier of the environment can put people off more than programming itself.

Then one day, Xiao Wang came to me with another dataset. This time, I didn't let her copy and paste it anywhere. I opened her computer, opened PowerShell, and typed a few commands. Ten minutes later, Jupyter Notebook was already open on her machine. I taught her to drag the data file into it and taught her to write her first line of Python code, `pd.read_csv`. The instant the data was loaded and she saw the table laid out neatly before her, the look on her face was exactly the same as mine many years ago, when I first completed that 4 GB data analysis with Python.

Not everyone needs to become a programmer. But if your daily work involves data, having some ability to process data locally is like opening another door for yourself. You can choose to trust cloud services, but you also have the ability not to rely on them.

For me, the greatest significance of uv is not how fast it is or how advanced its technology is. Its greatest significance lies in transforming the act of running Python locally from a task that requires specialized knowledge into something an ordinary person can do by copying and pasting a few commands.

It tore down that barrier.

In the end, the question a tool has to answer is never a technical one, but a human one.

When a threshold is so high that people are daunted by it, most people naturally choose to go around it. And cloud-based AI tools are precisely that detour. They offer convenience, but to some degree they also lead people to hand over part of their own sovereignty.

All uv does is flatten that threshold a little. But it flattens it enough that many people discover, for the first time, that they, too, can stand on this side of it.

That evening, the office fell quiet again. At Xiao Wang's desk, the terminal window and the Jupyter browser window were open side by side. She was still exploring, still learning by trial and error, but the data and the code were both on her own computer.

I stood behind her and watched for a while, without disturbing her.

The data that had been copied and pasted into a cloud dialog box now lay quietly in a local folder. It was no longer a string of bits uploaded and then downloaded, but had become a line of code that could be read, analyzed, and understood.

Out in the wider world, the cloud services that offered convenience were still there.

But at that moment, she had a choice of her own.

And that was probably enough.

-----

And one last thing: if all you want to know is how to install uv and use it in the simplest way, then this little compressed biscuit should be exactly what you need.

1. Installation: the more widely applicable method

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"

uv python install 3.13
```

2. Creating a project

```powershell
uv init
```

3. Adding a package to a project

```powershell
uv add <package-name>
```

4. Adding a global tool

```powershell
uv tool install <package-name>
```

5. Running in a project

```powershell
uv run script.py

uv run <package-tool>
```

-----

[^1]: This is the simple form; the more general version is: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`.
