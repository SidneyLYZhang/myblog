---
title: "Some Complaints About Python"
description: "A genuine rant, live from the complaint department... all kinds of baffling Python things..."
date: 2019-04-18T09:56:21+08:00
lastmod: 2019-04-18T09:56:21+08:00
draft: false
categories: ["Notes"]
tags: ["Python", "Rant", "Click", "Pampy"]
summary: "Starting from pitfalls encountered in everyday development, this post complains about some exasperating design choices in the Python ecosystem—especially the usage and documentation of libraries such as click and pampy—and also touches on writing command-line tools."
cover:
  image: "images/posts/py_packs_complaint/featured-image.jpg"
---

## Before we begin

Work is about helping others, and helping yourself too.

So it's also a necessity to make some commonly used tools to help everyone get their work done quickly... But I'm rather lazy: I start many things, yet drag my feet and progress is slow... Right now I've only managed to finish a small part of it... I really do drive myself up the wall...

After agonizing over it for a long time, I made this initial Python command-line tool, though in fact it isn't finished yet either...

## Judging data accuracy

This tool is for data consistency testing. Usually, the need for data consistency arises in the medical field, where it exists to confirm the consistency of different cases, examples, and medical results. But in my view, besides this use, there is another use: verifying the validity of arbitrary data.

Most of the time, verifying data validity needs to be assisted by other means, such as verification codes, blockchains, and so on. But when those means are lacking and some confirmation of the data is still needed, you can use consistency testing.

This usage is based mainly on an initial assumption: "different pieces of local data can all, to some extent, reflect the characteristics of the whole."

In general, data consists of samples taken under different conditions; some samples are larger, some smaller, but all are genuine local samples. So as long as any two samples are similar, they can be considered reflections of the same real sample. Based on such not-so-rigorous logic, verifying the accuracy of actual data ends up being more about seeking psychological comfort.

Then why do it at all?

Simply because there's a demand for it. In most cases, consistency testing is only the crudest way to judge whether data is accurate; a slightly more rigorous approach is to test whether the data are identically distributed. But even that isn't entirely logical. Even if you use Bayesian methods to verify multiple prior results, there's still a lack of complete certainty. After all, statistics is just the search for definite patterns within uncertainty, and the same pattern doesn't necessarily mean the same reality.

So, faced with this need, the best solution is still a blockchain or an accompanying verification code. But when you don't have those, you have to settle for the next best thing and take a rough shot at it. That's just how it is.

## Consistency testing

There are plenty of methods for consistency testing: the Kappa test, Kendall's W test, and so on; I've already implemented these two in the command-line tool. The methods commonly used for this kind of test fall into two categories: parametric and non-parametric.

Parametric methods are distribution comparisons. Common ones include:

1. KL divergence: that is, relative entropy. It's widely used in deep learning. It's mostly used to judge how much information is lost after approximating a distribution. Actually, in a similar way, you can also use KL divergence to measure the difference between two samples and see whether they're identically distributed. But thinking about it this way magnifies some statistical bias (error).
2. f-divergence: KL divergence is one case of f-divergence. It can handle more situations; of course, with differently defined f-divergences, the differences between the comparisons simply amount to differences in the definition of the measure. For example, Hellinger distance is another kind of f-divergence.
   f-divergence is defined as:
   $$
   D_{f}(P\parallel Q)\equiv \int _{{\Omega }}f\left({\frac  {dP}{dQ}}\right)\,dQ
   $$
3. Bregman divergence: or the Bregman distortion function. The focus of the comparison is the degree of noise, or rather the degree of dissimilarity. This is also better suited for comparison when you already have a set of real data; when there's no real data, it's hard to judge whether the noise is normal.
4. Wasserstein distance: this is used a lot in machine learning, much like KL divergence. But the difference is that Wasserstein distance directly compares the distributions, not the data based on the distributions. It is more useful than f-divergence.
   Wasserstein distance is defined as:
   $$
   W_{{p}}(\mu ,\nu ):=\left(\inf _{{\gamma \in \Gamma (\mu ,\nu )}}\int _{{M\times M}}d(x,y)^{{p}}\,{\mathrm  {d}}\gamma (x,y)\right)^{{1/p}}
   $$

Non-parametric methods:

1. Kappa Test: generally refers to Cohen's Kappa test, mostly used to compare the similarity of two cases under examination. But this method on its own is problematic, because it can only compare between two sets of data.
2. Fleiss' kappa: an enhanced version of Cohen's version, which can finally compare multiple groups. But the complexity goes up too.
3. Kendall's Coefficient of Concordance (W): that is, Kendall's W test.
   The KW test is defined as:
   $$
   W={\frac  {12 \sum _{{i=1}}^{n}(R_{i}-{\frac  {1}{n}}\sum _{{i=1}}^{n}R_{i})^{2}}{m^{2}(n^{3}-n)}}
   $$

Non-parametric consistency-testing methods like these are used in data testing in the social sciences and medicine. When applied to my data validation, what is tested and compared is whether different samples are genuine content about the same thing from different angles. Because truthfulness is inherent in the real sample itself, there should be consistency across samples with only four points.

Actually, writing all this math-like stuff really doesn't feel meaningful; it just makes things look somewhat professional, as if I'm not making things up off the cuff.

Of course, there's an element of making things up too. For example, using consistency to test data authenticity is itself a bit of a stretch. Although you could say there's some reasoning to it, it's hard to say whether that reasoning would withstand scrutiny—after all, there's no verification or proof, just a simple assumption and a bit of inference. Readers, just take it with a grain of salt and have a laugh. I'll have to wait until I have time to think properly about how to make the results rigorous.

## Complaints about click

Now, the complaining begins.

First, click really is way, way better to use than Python's built-in argparse, but the problems haven't decreased. There are still lots and lots of them.

What leaves me most speechless is that the error messages make absolutely no sense... an error at A, but it drags you to W for the error... Such absurd problems had me confused for a long time before I could fix the program. As for what causes errors to appear this way, I can only console myself by guessing that it's also because of how click constructs parameters and variables.

So, the errors I've run into most come from:

* The `argument` parameter can't have help!!!! That is, in `@click.argument('name')` you can't add `help = 'help texts'`. Do you know how that feels? People might not understand the commands I write, because there's no help description for this parameter. Of course, it's not that there's no solution—you can use a group to add subcommands to solve it—but the result is that the command-line tool becomes more complicated.
* A command-line tool can have only one entry point. If you have many subcommands, bind all the commands under the group's `def`, and use this function as the entry point. So click still offers a lot of convenience for creating mutually exclusive commands.
* For recognizing file paths, click still needs to use the `click.path` method; passing a path directly and treating it as str will cause errors.

Apart from these problems, click is still super nice to use.

## Complaints about Pampy

To be honest, at first I thought Pampy was not far off from Haskell's pattern matching, but I didn't expect it to fall short by so much... There's no `NUM` keyword to match all numeric types, and you can't match a specific single element either; it's really frustrating...

So when you need to match a particular form, you have to write out every case. For example, to match a list with only two elements, I have to write all the matches: `[int, str],[int, int],[str, str],[str, int]`. But, as I said earlier, if my elements are now of type `numpy.int64`, then they won't match the corresponding data.

So to use pampy, you need to consider fairly comprehensively the types you'll need to match, and then carefully design the match patterns. Or convert the error-prone content into something pampy can accept.

Of course, pampy also supports matching the type `MyClass`, but it's actually not convenient to use, because you still have to convert types; the work doesn't decrease.

Of course, the good part is that Pampy really does give users like me, who are extremely familiar with functional programming, more ways to put our habits into practice. And the readability of the code improves too. These are all benefits Pampy brings. They're very much worth acknowledging. It's just that these shortcomings still need to be addressed.

Another problem is that not many people actually use Pampy. After all, Python itself already supports plenty of functional programming paradigms. And pattern matching is mostly treated as a kind of substitute for "switch case" or "if else".

But from my experience in Haskell, pattern matching is not just a substitute; in terms of readability it is a huge step forward over those two patterns. More importantly, pattern matching provides enough of a foundation for recursive solutions to similar patterns.

Speaking of recursion, I have to complain about pampy's recursion length problem too: recursion on a binary tree of 100 elements is already pampy's limit. So Python fundamentally isn't a language that fully supports functional programming. And for that reason, pampy still has a huge distance to cross before it becomes a truly convenient pattern-matching tool.

## The complete consistency-testing program

Posting the complete program doesn't really mean much—I've already gotten all my complaints out of my system, so what else is there? Maybe I'll just pad the word count.

```python
# AUTHOR    : Liangyi ZHang <ly.zhang.1985@gmail.com>
# LICENSE   : MIT License

# PACKAGES

import pandas as pd
import numpy as np
import click
from sklearn.metrics import cohen_kappa_score
from scipy.stats.distributions import chi2
from pampy import match, HEAD, TAIL

# COMMANDTOOL

@click.command()
@click.argument("filename", type = click.Path(exists = True))
@click.option('--idx/--no-idx', default = False, 
                help = 'Whether the CSV file contains a column header. The default is not included. CSV文件是否包含列标题，默认不包含。')
@click.option('--kendallsw', 'functype', flag_value = 'kendallsw', default = True,
                help = 'Consistency test using the Kendalls W method (default) . 使用Kendalls W方法进行一致性检验（默认选择）。')
@click.option('--kappa', 'functype', flag_value = 'kappa',
                help = 'Consistency test using the Kappa method. 使用Kappa方法进行一致性检验。')
def computingResult(filename, functype, idx):
    '''
        一致性检验工具，目前主要实现Cohen's Kappa检验与Kendall's W检验。\n
        由于Cohen's Kappa检验是双元检验，多于两个被检情况时会自动检验每两种情况的一致性。\n
        程序默认使用Kendall's W检验进行一致性分析。\n
        数据使用csv文件输入，每一列为一个被检情况。\n
        \t\n
        FILENAME  \t  Data file(in csv). 数据文件（csv格式）。
    '''
    mkdata = getDatas(okFP(filename), idx)
    res = match(
        functype,
        'kendallsw', kendallsW(mkdata) ,
        'kappa', kappa(mkdata)
    )
    format_echo(res)

# FUNCTIONS

def okFP(pfile):
    return(pfile.replace('\\', '/'))

def getDatas(dafile, idx):
    if idx :
        hns = 0
    else :
        hns = None
    return(pd.read_csv(dafile, header = hns, sep = ','))

def kendallsW(datas): #computing kendall's w test
    dim = datas.shape
    S = np.var(list(datas.apply(sum, axis = 0))) * dim[1]
    d = (dim[0]**2)*(dim[1]**3 - dim[1])
    w = S / d
    xx = dim[1] * (dim[0] - 1) * w
    df = dim[0] - 1
    pv = chi2.sf(xx, df)
    return({'type' : 'Kendall\'s W Test',
            'value' :  w ,
            'p-value' : pv })

def namePair(lnames):
    return(
        match(
            lnames,
            [int, int], lambda a,b : [(a, b)] ,
            [str, str], lambda a,b : [(a, b)] ,
            [str, int], lambda a,b : [(a, b)] ,
            [int, str], lambda a,b : [(a, b)] ,
            [HEAD, TAIL], lambda a,t : list(map(lambda x : (a, x), t)) + namePair(t)
        )
    )

def amend(samp, floornum):
    if samp[1] < floornum :
        return((samp[0] , 1 + samp[1]))
    else :
        return(samp)

def okType(x):
    if 'int' in str(type(x)):
        return(int(x))
    else :
        return(str(x))

def kappa(datas): #computing kappa test
    dns = list(map(lambda x : okType(x), list(datas.columns.values)))
    if datas.shape[1] > 2 :
        pns = namePair(dns)
        res = dict(zip(
            list(map(lambda x : ' - '.join([str(y) for y in x]), pns)),
            list(map(lambda x : cohen_kappa_score(datas[x[0]],datas[x[1]]), pns))
        ))
    else :
        res = cohen_kappa_score(datas[dns[0]],datas[dns[1]])
    if isinstance(res, dict) :
        res = dict(list(
            map(lambda x : amend(x, 0) , zip(res.keys(),res.values()))
        ))
    else :
        if res < 0 :
            res = 1 + res
    return({'type' : 'Kappa Test',
            'value' :  res })

def format_echo(datas):
    print('\n' + '='*100 + '\n')
    print('使用 {} 方法对数据的一致性进行检验：'.format(datas['type']))
    print('\n')
    vdl = datas['value']
    if isinstance(vdl, dict):
        for c in vdl :
            print("被检情况{0:>10s}之间的一致性为:{1:1.5f}".format(c, vdl[c]))
    else :
        print("被检情况之间的一致性为:{0:1.5f}".format(vdl))
    if 'p-value' in datas.keys() :
        print("一致性的p值为:{0:2.5f}%".format(datas['p-value']*100))
    print('\n' + '='*100 + '\n')
    print(
    '''
        程度说明：
        0%  ~ 25%： 较底的一致性水平。
        25% ~ 75%： 一般程度的一致性。
        75% ~ 100%：极高一致性。
    ''')

# MAINSPROGRAM

if __name__ == "__main__":
    computingResult()
```

You can [download](https://github.com/SidneyLYZhang/NewTVProgram/blob/master/pythonCLT/consistency.py) the complete program above on my GitHub.

## What's next

I plan to find time to add other non-parametric consistency-testing methods to this command-line tool. At the same time, I'll add p-value calculations for each method.

I'll probably also add calculations for f-divergence or KL divergence and for Wasserstein distance, because I actually need to use these two calculations quite often. Although these two calculations are mostly used in deep learning, they can also be used to consider the difference between two sets of data, and sometimes they're quite effective on certain problems.

*****

## Copyright statement:

For the code:

MIT License

Copyright (c) 2019 Liangyi Zhang (SidneyZhang)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

For the article:

This work (specifically the article written here) is licensed under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License](http://creativecommons.org/licenses/by-nc-sa/4.0/).
For commercial use, please contact me by email at <zly@lyzhang.me>.

*****

## References:

1. https://scikit-learn.org/stable/modules/model_evaluation.html#cohen-kappa
2. http://www.real-statistics.com/reliability/kendalls-w/
3. https://stackoverflow.com/questions/11725115/p-value-from-chi-sq-test-statistic-in-python
4. https://github.com/santinic/pampy
5. Anna-Lena Popkes (February 2, 2019): "[Kullback-Leibler Divergence](http://alpopkes.com/files/kl_divergence.pdf)"
6. https://en.wikipedia.org/wiki/F-divergence
7. Olkin, I. and Pukelsheim, F. (1982). "The distance between two random vectors with given dispersion matrices". Linear Algebra Appl. 48: 257–263.
8. https://ncss-wpengine.netdna-ssl.com/wp-content/themes/ncss/pdf/Procedures/PASS/Kappa_Test_for_Agreement_Between_Two_Raters.pdf
9. http://www.real-statistics.com/reliability/fleiss-kappa/
10. Corder, G.W., Foreman, D.I. (2009).Nonparametric Statistics for Non-Statisticians: A Step-by-Step Approach Wiley, ISBN 978-0-470-45461-9
