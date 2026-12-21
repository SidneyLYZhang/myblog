---
title: "Processing Data with Dask in Python"
description: "A beginner's guide to using Dask in Python."
date: 2020-01-13T11:29:21+08:00
lastmod: 2020-01-13T11:29:21+08:00
draft: false
categories: ["Notes"]
tags: ["Python", "Dask", "Data Science"]
summary: "When data files swell to 1.5 GB while the office computer has only 2 GB of memory, moving pandas' reading and cleaning to Dask becomes a necessity. This post introduces the basics of Dask DataFrame, how it differs from pandas, and a few things to watch out for in practice."
cover:
  image: "images/posts/beginning_with_dask_in_python/featured-image.jpg"
---

### Opening

I had always used Pandas for data processing, because I had never run into truly enormous datasets. So I never paid much attention to how much memory Pandas consumed. Until recently...

Things have been more than a little frustrating lately: the datasets I've had to work with keep getting bigger, and almost any single data file now takes up 1.5 GB... The junk computer at work has only 2 GB of RAM, which isn't even enough to load the data...
So I was forced to start a major refactor of the underlying structure of my analysis.

The first thing that needed reworking was the basic data-processing layer—the reading and cleaning stage.
In other words, I would replace the pandas-based processing with Dask. However, I felt I should keep some of the pandas code around for a rainy day; after all, the surge in data volume is a recent development.
My estimate of how things will change going forward is still rather vague, so keeping a few extra options seemed like a good idea.

In addition, further down I've translated the official Dask best practices, covering only two of them: the general Dask best practices and the Dask DataFrame best practices. If that's what you need, feel free to skip ahead. The first part is just some personal notes and thoughts.

Of course, before I'd heard of Dask, I had tried writing my own method for handling huge datasets. It worked terribly, and I'd only make a fool of myself... so I won't mention it here. In short, if anything written here is amiss, I'd be very grateful for your feedback so I can improve it.

### Development: Getting Started with Dask

[Dask](https://dask.org/) first came to my attention while I was searching DogeDoge for “large csv python”, when I came across the article [Dask – A better way to work with large CSV files in Python](https://pythondata.com/dask-large-csv-python/). Dask's official description of itself also explains its capabilities very clearly.

> _Dask is an extremely flexible library for parallel computing in Python._
> 
> _Dask is a flexible library for parallel computing in Python._

Dask documentation: [Dask](https://docs.dask.org/en/latest/)

#### (1) Installation

I chose to install it with “pip”. Since I have four versions of Python installed on my computer (2.7, 3.6, 3.7, 3.8), installation was slightly more involved:

```powershell
PS >  py -3.6 -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple "dask[complete]"
```

Because Dask contains many components, a plain install (`pip install Dask`) only installs the core packages. My use case needed more than that, so I chose to install everything.

#### (2) Basic usage

I mainly needed some of Dask DataFrame's functionality, so most of my practice was focused on that part, with a bit of Dask Array thrown in.

```python
# 加载包
import dask.dataframe as dd
# 设定必要数据
cnames = ["userid","program","name","type","x","y","lastdate"] #数据列名称
cfuns = {
    "name" : 'category',
    "type" : 'category'
} # 列数据类型
#加载数据
y = dd.read_csv("test_1800w.csv", sep = ';', names = cnames, dtype = cfuns, parse_dates = ['lastdate'])
```

Using `y.head()` shows the first five rows of data:

```python
           userid  program name type        x   y             lastdate
0  19961001121987  3500675  NaN  NaN  1286.05  64  2019-11-16 17:38:23
1  19951002102741  3511631  NaN  NaN     0.08   1  2019-11-09 15:15:27
2  19961001121987  3497986  NaN  NaN    13.00   1  2019-11-12 22:19:14
3  19961001121987  3496198  NaN  NaN     5.93   1  2019-11-16 18:15:27
4  19961001121987  3497603  NaN  NaN    13.00   1  2019-11-20 21:56:18
```

Dask DataFrame is far more efficient than Pandas DataFrame at reading and initializing data. Of course, this only applies to large datasets—for example, this “test_1800w.csv” file of mine has 18 million rows. Even on a desktop with 32 GB of RAM and an i7 processor (my machine at home), it takes a long time to finish loading.

Adding a column works the same way as in Pandas:

```python
>>> y['hour'] = y.lastdate.dt.hour
```

Two methods I used a lot in Pandas are dataframe.groupby and dataframe.pivot_table. Dask DataFrame has both built in as well. (What a relief—no need to rush to write the corresponding algorithms myself.)

For groupby, basic usage is much simpler. For example, to group by the values in one column and sum another column:

```python
>>> y.groupby('type').x.sum()
Dask Series Structure:
npartitions=1
    int64
      ...
Name: x, dtype: int64
Dask Name: series-groupby-sum-agg, 105 tasks
```

At this point you can see one of Dask's impressive features: lazy evaluation. I use Haskell precisely because I like its functional programming and lazy evaluation. For someone like me, that makes it easier to write programs the way I'm used to and adapt them to more situations. Python generally doesn't support lazy evaluation, and functional programming has a smaller following here. Especially when computing on extremely large datasets, the lazy evaluation Dask offers has saved me a great deal of effort.
In other words, when we're preparing a dataset—adding columns, changing column data types, or making whatever modifications along the way—the actual result is only computed when `compute()` is called. For large volumes of data, that helps an awful lot.

To actually get the result, you just append the `.compute()` method: `y.groupby('type').x.sum().compute()`.

Because Dask is a pre-built collection of programs for parallel data processing, using pandas DataFrame's `agg` function on a Dask DataFrame is a little different.

For the common functions `sum`, `max`, `min`, `count`, and `mean`, we can use the same operations as in pandas:

```python
>>> y.groupby('type').agg({'x':sum,'y':max})
```

If you need to use custom functions as you would in pandas, you'll need the Aggregate functionality Dask provides. It isn't really complicated—you just break the computation into stages and define them in advance.
The core method for custom functions is `dd.Aggregation()`.

```python
>>> unique_count = dd.Aggregation(
    name = "unique_count",
    chunk = lambda x : x.unique(),
    agg = lambda s : len(s)
)
>>> y.groupby('type').agg({'userid': unique_count})
```

This example defines a custom “unique_count” method that counts the number of distinct user IDs in each type. As for using `dd.Aggregation`, I think it's worth jotting down a few notes:

> name : str
>
>   The name of the aggregation; it must be unique, and intermediate results will be identified by this name.
>
> chunk : callable
>
>   The function called on each block that groupby partitions the data into. It can return a Series or a tuple, and in either case the corresponding index must match that of the data in the block.
>
> agg : callable
>
>   The function that aggregates the results of each chunk's computation. The grouping stays the same. If the chunk step returns a tuple, the aggregation function's arguments must correspond to each element of the tuple.
>
> finalize : callable
>
>   An optional final computation step that again operates on the aggregated result.

The official documentation gives an example that uses all four parameters, a method for calculating the mean:

```python
>>> custom_mean = dd.Aggregation(
        name = 'custom_mean',
        chunk = lambda s: (s.count(), s.sum()),
        agg = lambda count, sum: (count.sum(), sum.sum()),
        finalize = lambda count, sum: sum / count
    )
>>> df.groupby('g').agg(custom_mean)
```

Dask DataFrame differs a little from Pandas DataFrame when indexing data. Normally, for a Pandas DataFrame called `test`, you can index its “name” column simply with `test.name`.
But in Dask this causes some issues:

```python
>>> y.type
Dask Series Structure:
npartitions=25
    category[unknown]
                  ...
          ...
                  ...
                  ...
Name: type, dtype: category
Dask Name: getitem, 100 tasks
```

In other words, even selecting a single column in Dask is still lazy, so when you actually want to __index into__ the data, you still need `compute()`:

```python
>>> y.type.compute()
0         电视剧
1         电视剧
2         电视剧
3         电视剧
4         电视剧
         ...
387473     购物
387474     购物
387475     购物
387476     购物
387477     购物
Name: progtype, Length: 18590294, dtype: category
Categories (30, object): [电视剧, 新闻, 曲艺, 电影, ..., 时尚, 法治, 科教, 购物]
```

Dask DataFrame also supports other pandas indexing methods, such as `y.loc`, `y.iloc`, `y[['name','x']]`, and so on.

#### (3) Things to watch out for

Using `dask.dataframe.pivot_table` is nothing special compared with Pandas DataFrame. Although the function has fewer parameters than pandas', the overall experience feels more concise.

```python

```

But if you actually run it this way, you'll get an error. The same goes for the `dd.get_dummies` function.

```python
>>> dd.get_dummies(y)

------------------------------------------------------------------------------------------------------------------------

<stdin> 1 <module>

reshape.py 157 get_dummies
raise NotImplementedError(unknown_cat_msg)

NotImplementedError:
`get_dummies` with unknown categories is not supported. Please use `column.cat.as_known()` or `df.categorize()` beforeha
nd to ensure known categories

>>> dd.pivot_table(y, index='type', columns='name', values='x', aggfunc='mean')

------------------------------------------------------------------------------------------------------------------------

<stdin> 1 <module>

reshape.py 227 pivot_table
"'columns' must have known categories. Please use "

ValueError:
'columns' must have known categories. Please use `df[columns].cat.as_known()` beforehand to ensure known categories

```

The error you get from running this directly is actually a little Dask pitfall, if you're not careful... The methods for reshaping a DataFrame ([Reshape DataFrame](https://docs.dask.org/en/latest/dataframe-api.html#reshape-dataframes)) all require the Categories dtype, and specifically Categories in __Known__ mode.

There are three methods for reshaping data:

1. dd.get_dummies()
2. dd.pivot_table()
3. dd.melt()

For Dask, there are two kinds of Categories it recognizes: one is unknown, and the other is known. The difference lies mainly in the internal `_meta` data: “known categories” can satisfy the needs of static computation, while unknown ones cannot.

To determine whether a column's Categories are known, you can use `column.cat.known`. For example:

```python
>>> y.name.cat.known
False
```

Right now, the “name” column in our “y” data is not a known Categories type.

To eliminate the unknown status, Dask offers two approaches. One is the method mentioned in the error message: `df[columns].cat.as_known()`, which can only operate on one column at a time. The other is much more powerful: it converts all Categories columns to Known at once, namely `df.categorize()`. This method does generate a new Dask DataFrame, but because Dask computes lazily, this has no noticeable impact on actual memory consumption. Of course, you can also copy the new data to the existing variable.

```python
>>> y = y.categorize()
>>> y
Dask DataFrame Structure:
               userid program            name             type        x      y        lastdate   hour
npartitions=25
                int64  int64  category[known]  category[known]  float64  int64  datetime64[ns]  int64
                  ...    ...              ...              ...      ...    ...             ...    ...
...               ...    ...              ...              ...      ...    ...             ...    ...
                  ...    ...              ...              ...      ...    ...             ...    ...
                  ...    ...              ...              ...      ...    ...             ...    ...
Dask Name: categorize_block, 176 tasks
```

### Turn: Rethinking the Underlying Structure

In my day-to-day work, most of the time I'm reading data from very large files, and a fair number of times I extract it directly from a database.

So for data of a certain size I want Dask to handle it, while for other large datasets Pandas DataFrame is already sufficient.

That meant I needed a more convenient class—one that could quickly help me fetch the data I need, save computed results, use some of Dask's features faster and more easily, and still offer pandas' speed for small datasets.

__Most important of all: it has to be convenient for me to use.__

So my general workflow is: get data -> fill na/null -> add auxiliary data -> select data -> group by / pivot -> Machine Learning -> save results.

In this workflow, apart from the machine learning part, which can't necessarily be handled by Dask, there are also times when I need TensorFlow or PyTorch for analysis. With the help of `tf.contrib.learn.extract_dask_data` or [this official Dask answer](https://github.com/dask/distributed/blob/177dfb891089cc872bab34fb8369d75cae13bc0a/distributed/protocol/torch.py), Dask can still be used with TensorFlow and PyTorch.

Of course, Dask also has some popular machine learning methods built in; for details, read the official [Dask-ML](https://ml.dask.org/index.html) documentation to learn and use them.

In short, except for small datasets, I use Dask for the data-processing part, and most of the time I then import the results into other functions. That is to say, my refactoring focused mainly on the reading stage and the actual output stage.

Because pandas DataFrame and Dask DataFrame are the same in many respects, the refactoring process is much simpler.

The initialization method just records database information or a file path. The data-fetching method calls Dask's or pandas' read functions, and the rest of the process is similar. What differs is that, for convenience, I also needed to build in some computation methods to support groupby and pivot_table aggregation.

### Conclusion

Below is my translation of Dask's best practices, to make up for the inadequacies and imperfections in my own usage and explanations, along with a few notes and additions.

#### (1) Best practices

[This official best-practices guide](https://docs.dask.org/en/latest/best-practices.html) is about using Dask and has already been [translated by someone](https://blog.csdn.net/m0_37712274/article/details/93379488). Here is my translation, with the [best practices](https://docs.dask.org/en/latest/dataframe-best-practices.html) for Dask DataFrame added. As for the other two best-practices articles, I'll get to them when I have the time and the need.

##### Dask Best Practices

Getting started with the Dask API is easy, but using it well takes some experience. So here are some recommended practices, along with solutions to common problems.

This section focuses on general best practices for the Dask API. Readers may also want to look first at the best practices for specific APIs:

* [Arrays](https://docs.dask.org/en/latest/array-best-practices.html)
* [DataFrame](https://docs.dask.org/en/latest/dataframe-best-practices.html)
* [Delayed](https://docs.dask.org/en/latest/delayed-best-practices.html)

__Start small__

Parallelism brings extra complexity and computational overhead. Sometimes it is necessary for large problems, but usually it isn't. Before adding a parallel system such as Dask to your workflow, you may want to try some other solutions first:

- __Use better algorithms or data structures__: first try the faster functions offered by NumPy, Pandas, and Scikit-Learn. This may require discussing things with the relevant experts or reading their documentation more carefully to find better pre-built algorithms.
- __Better file formats__: using efficient binary formats that support random access generally helps you handle datasets larger than memory more simply and effectively. See the [_Store data efficiently_](https://docs.dask.org/en/latest/best-practices.html#store-data-efficiently) section.
- __Rewrite your code__: after rewriting your code with Numba or Cython, parallelism may no longer be necessary. Or you can use the multicore support those libraries provide.
- __Sampling__: if you have a very large amount of data, using all of it may not be the best approach. Through intelligent sampling you can get the same result from a smaller subset.
- __Review__: if you want to speed up slow code, it's important to understand why that code is slow. Spending some time reviewing your code can help you find the reasons. Those reasons can also help you better understand whether parallel computing would improve the speed, or whether there's a better approach.

__Use the dashboard__

Dask's dashboard can help you understand the state of your running program. This information can help guide you to a more effective solution. Parallel and distributed computing introduces some new computational costs that need attention, and these can make your intuition unreliable. Using the dashboard can help you relearn what is fast and what is slow, and how to deal with it.

Read the [Dask dashboard documentation](https://docs.dask.org/en/latest/diagnostics-distributed.html) for more information.

__Avoid overly large partitions__

Your data chunks should be small enough to be loaded quickly into the memory currently available. Use the partition size of a Dask DataFrame and the chunk size of a Dask Array to control loading speed.

Dask loads as many data chunks on a machine as the machine has cores. So if you have 1 GB chunks and ten cores, Dask will use at least 10 GB of memory. In addition, Dask needs two or three times as many chunks for computation, because there is always some other work to handle.

If you have a ten-core machine with 100 GB of memory, you might choose 1 GB chunks; ten chunks per core can give Dask better space utilization while avoiding tasks that are too small.

Remember that you also need to avoid chunks that are too small. The next section says more about this.

__Avoid overly large graphs__

Dask's workflow is based on _tasks_. A task is a Python function, such as `np.sum` applied to a Python object like a Pandas dataframe or a NumPy array. If you're using Dask data with many partitions, every operation you use, such as `x+1`, generates many tasks—at least as many tasks as there are partitions.

Each task carries some computational overhead. This is roughly between 200 microseconds (us) and 1 millisecond (ms). Computing thousands of tasks is still fine: it only takes a few seconds and won't cause you any trouble.

But if you have a gigantic graph containing millions of tasks, that's a big problem—not only because it will take anywhere from tens of minutes to several hours to compute, but also because such a huge graph places a heavy burden on task scheduling.

You can solve this problem as follows:

* Create smaller graphs. You can do this by:
  * __Increase the chunk size__: if you have 1000 GB of data and use 10 MB chunks, you'll have 100,000 data partitions. Any operation will add at least 100,000 tasks. But if you increase the data chunk size to 1 GB or more, you reduce the computational overhead by several orders of magnitude. This requires your machine to have more than 1 GB of memory, though that's fairly typical for very large workloads.
  * __Fuse operations__: Dask itself does only a little of this kind of work, but you can help it. If you have a complex computation made up of many sub-computations, you can use functions like `da.map_blocks` and `dd.map_partitions` to pack these operations into a single Python function. In general, it's best to move some administrative operations into your own function. That way Dask's process management no longer has to think about how best to schedule those operations.
  * __Break up your computation__: for very large computational needs, you can try sending smaller chunks of data to Dask each time. For example, if you're processing PB-scale data but find that Dask can only handle 100 TB well, you may need to split your computation into ten parts and then compute them one by one.

_Translator's note: “graphs” here refers, in the official Dask documentation, to the computation structure formed by all the branches of a Dask distributed computation. This structure can be described using a tree diagram; the meaning of “graph” here can also be understood as the complete set of parallel computation requirements for breaking down extremely large data._

__Learn about custom operations__

The high-level Dask collections (array, dataframe, bag) already include common operations that conform to the NumPy and Pandas standard APIs. However, many Python operations are complex, and there are many operations the high-level APIs don't cover.

Fortunately, custom development can solve this:

* All collections have the `map_partitions` and `map_blocks` functions, which allow users' custom functions to replace some operations in Pandas DataFrames and NumPy Arrays. Because Dask collections are built on standard Python objects, it is usually easy to map a custom function across the partitions of a dataset without changing the pre-built functions.
  ```python
  df.map_partitions(my_custom_func)
  ```
* More complex mapping functions (`map_*`). Sometimes custom operations can't be perfectly parallel (embarrassingly parallel _Translator's note: in parallel computing, this means “solving many similar independent tasks at the same time; the tasks barely need scheduling between them.” For details, see [Wikipedia](https://en.wikipedia.org/wiki/Embarrassingly_parallel)._ ), but they still need many advanced commands. For example, you may need to get a small amount of information from one data partition to the next, or you may want to build a custom aggregation function. Dask's collections already provide good ways to support these needs.
* For more complex computational workflows, you can convert your set of operations into independent chunks, and schedule those chunks with Dask Delayed as the computation requires. All Dask collections include the `to_delayed` method.

|                Method                     |              Description              |
| :---------------------------------------- | :---------------------------------- |
| `map_partitions(func, \*args[, meta, …])` | Apply a Python function to each DataFrame partition |
| `rolling.map_overlap(func, df, before, after, …)` | Apply a function to each data partition, sharing row data from neighboring partitions. |
| `groupby.Aggregation(name, chunk, agg[, finalize])` | User-defined aggregation method |
| `blockwise(func, out_ind, \*args[, name, …])` | Tensor operations: standard inner and outer products |
| `map_blocks(func, \*args[, name, token, …])` | Map a function across all computation chunks and Dask arrays |
| `map_overlap(x, func, depth[, boundary, trim])` | Map a function onto a Dask array with overlapping parts |
| `reduction(x, chunk, aggregate[, axis, …])` | The general method for reduction |

__Stop using Dask when you no longer need it__

In many workflows, Dask is needed to read a very large dataset, reduce it to the data you need, and then iterate over only a small amount of data at a time for computation. When the remaining data is small, you can stop using Dask; ordinary Python methods may be more efficient.

```python
df = dd.read_parquet("lots-of-data-*.parquet")
df = df.groupby('name').mean()  # 大量减少数据
df = df.compute()               # 后续可以使用Pandas/NumPy进行计算
```

__Persist when you can__

Accessing data from RAM is usually much faster than accessing it from disk. Once you have your data in a clean state, you can continue processing it in RAM very comfortably. Data in a clean state generally has the following two characteristics:

1. It fits in memory.
2. It is compact enough that, no matter how you experiment with different analyses, it retains its existing state.

```python
df = dd.read_parquet("lots-of-data-*.parquet")
df = df.fillna(...)  # 惰性清洗数据
df = df[df.name == 'Alice']  # 缩小数据到合理的尺寸

df = df.persist()  # 触发计算，并保留在分布式的RAM中
```

Please note that this only makes sense on a distributed system (otherwise, as mentioned above, you may need to keep using Dask).

__Store data efficiently__

As computing power grows, you'll find that data retrieval and input/output (I/O) gradually occupy most of the total run time. In addition, parallel computing usually adds new constraints to how you store your data, especially when the operations you plan to perform on the data require random reads of data blocks.

For example:

* For compressed files, you may find that using newer formats such as lz4, snappy, and Z-Standard instead of gzip and bz2 offers better performance and random-access capability.
* For storage formats, you may find you need self-describing formats—formats optimized for random access, metadata storage, and binary encoding—such as Parquet, ORC, Zarr, HDF5, GeoTIFF, and so on.
* When computing in the cloud, you may find that many older formats (such as HDF5) don't do the required job very well.
* You may want to partition or chunk your data in a way that matches your usual query patterns. In Dask DataFrame, this might mean quickly locating and joining data by choosing a column. For Dask DataFrame, you may also need to choose a block size that matches your retrieval method and algorithm.

__Processes and threads__

If you need to do mathematical operations with NumPy, Pandas, scikit-learn, numba, and other libraries that release the GIL, you'll probably want to use many threads. If you process text data, or Python datasets such as lists and dictionaries, you'll probably want to use many processes.

If you're using a large machine with many threads (at least 10 threads), you can split the computational work into at least a few processes. Python can handle up to 10 threads per process, but a process with 50 threads won't work.

For more comprehensive information about threads, processes, and how to configure them in Dask, see the [scheduler documentation](https://docs.dask.org/en/latest/scheduling.html).

__Load data with Dask__

If you need to use larger Python objects, please create them with Dask. One common anti-pattern we've seen is that people often create large Python objects outside of Dask and then hand those objects over to Dask to manage. This works, but it means Dask must operate on these huge Python objects through their metadata, rather than using ordinary Dask operations to control the result.

Here are some common patterns, so that you can use better methods to handle them:

_DataFrames_

```python
# 不要这样

ddf = ... a dask dataframe ...
for fn in filenames:
    df = pandas.read_csv(fn)  # 使用Pandas本地读取数据
    ddf = ddf.append(df)            # 添加到Dask
```

```python
# 可以这样

ddf = dd.read_csv(filenames)
```

_Arrays_

```python
# 不要这样

f = h5py.File(...)
x = np.asarray(f["x"])  # 在本地使用Numpy array获取数据

x = da.from_array(x)  # 交由dask处理
```

```python
# 可以这样

f = h5py.File(...)
x = da.from_array(f["x"])  # 直接使用dask读取数据
```

_Delayed_

```python
# 不要这样

@dask.delayed
def process(a, b):
    ...

df = pandas.read_csv("some-large-file.csv")  # 本地建立超大数据集
results = []
for item in L:
    result = process(item, df)  # 每个循环中均包含这个巨大数据集df
    results.append(result)
```

```python
# 可以这样

@dask.delayed
def process(a, b):
    ...

df = dask.delayed(pandas.read_csv)("some-large-file.csv")  # 使用Dask构建数据对象
results = []
for item in L:
    result = process(item, df)  # 每个循环仅包含指针
    results.append(result)
```

__Avoid repeated computation__

When making separate `Dask.compute()` calls, use a shared computation for related results:

```python
# 不要重复调用compute计算

df = dd.read_csv("...")
xmin = df.x.min().compute()
xmax = df.x.max().compute()
```

```python
# 同时计算多个结果

df = dd.read_csv("...")

xmin, xmax = dask.compute(df.x.min(), df.x.max())
```

This way, Dask only needs to compute the shared part once (for example, the dd.read_csv call above), rather than repeating it every time.

##### Dask DataFrame Best Practices

Getting started with Dask DataFrame is easy, but using it well still takes some experience. So here are some recommended practices, along with solutions to common problems.

_Translator's note: This sentence is so pointless... it's almost identical to the first sentence of the Dask API section._

__Use Pandas__

For data that fits in RAM, Pandas is usually faster and easier to use than Dask DataFrame. Although “big data tools” sound very impressive, they are almost always a little worse than ordinary data tools, even though those tools are also quite suitable for this kind of application.

__Reduce the data, then use Pandas__

Similar to the above: even if the dataset is enormous, at some point the data may be reduced to a manageable size. Then it's time to switch to Pandas.

```python
df = dd.read_parquet('my-giant-file.parquet')
df = df[df.name == 'Alice']              # 选择一个子集
result = df.groupby('id').value.mean()   # 缩减数据量
result = result.compute()                # 转化为Pandas Dataframe
result...                                # 使用Pandas继续后续运算
```

__Pandas performance tips for Dask DataFrame__

Ordinary Pandas performance tips (for example: avoiding apply, using vectorized operations, using categorical types, and so on) all apply to Dask DataFrame as well. For a more complete and thorough introduction to this topic, see [Tom Augspurger](https://github.com/TomAugspurger)'s [Modern Pandas](https://tomaugspurger.github.io/modern-1-intro).

__Use an index__

A Dask DataFrame can be sorted by a single column. Operations on that column can be very fast. For example, if your dataset is sorted by time, you can quickly select data for a specific date or perform time-series join operations, and so on. You can check whether the data has already been sorted using the `df.known_divisions` attribute. You can set the index column with the `.set_index(column_name)` method. This operation is expensive, so use it carefully (as shown below):

```python
df = df.set_index('timestamp')  # 设定索引以加速一些运算

df.loc['2001-01-05':'2001-01-12']  # 如果你有索引那么它的运行就会很快
df.merge(df2, left_index=True, right_index=True)  # 这个运算也会很快速
```

For more information, see the documentation on [dataframe partitions](https://docs.dask.org/en/latest/dataframe-design.html#dataframe-design-partitions).

__Avoid full-data shuffles__

Setting an index is an important but expensive operation (as mentioned above). You probably won't use it often, but when you do, you need to persist the result (see below).

Many operations, such as `set_index` and `merge/join`, are much more challenging in parallel or distributed systems than in single-machine, in-memory use. In particular, operations that rearrange data consume more memory resources. For example, if your data is already arranged by user ID and you now want to reorder it by time, all the data partitions need to exchange the relevant fragments with each other to satisfy the ordering. This can be a highly concurrent process, especially for a cluster.

So do set an index, but don't do it often. After setting the index, if you're using a cluster, you may want to persist the data with `persist`:

```python
df = df.set_index('column_name')  # 不要经常这么做
```

Also, `set_index` has some parameters that can speed up the operation under certain conditions. For example, if you know your dataset is already sorted, or you know what value the dataset is partitioned on, you can use that knowledge to speed up `set_index`. For more information, see the [set_index documentation](https://docs.dask.org/en/latest/dataframe-api.html#dask.dataframe.DataFrame.set_index)

```python
df2 = df.set_index(d.timestamp, sorted=True)
```

__Persist intelligently__

> ! Note
> 
> These sections are relevant only to users of distributed systems.

A typical DataFrame workflow looks like this:

1. Load data from files
2. Filter the data down to a specific subset
3. Clean the data and set the index
4. Run complex queries on this index

The typical process is to load, filter, and clean the data, then keep the result in memory. After that, every complex query can run against the in-memory data without going through the full “load–filter–clean” process again. To do this, you use the [`client.persist`](https://distributed.dask.org/en/latest/api.html#distributed.client.Client.persist) method:

```python
df = dd.read_csv('s3://bucket/path/to/*.csv')
df = df[df.balance < 0]
df = client.persist(df)

df = df.set_index('timestamp')
df = client.persist(df)

>>> df.customer_id.nunique().compute()
18452844

>>> df.groupby(df.city).size().compute()
...
```

Persistence is important because Dask DataFrames usually compute lazily. It's one way to tell the cluster that it should start computing everything defined so far, and then try to keep the results in memory. You get a new DataFrame that is equivalent to the DataFrame before persisting, but which now points to data you can use right away. The old DataFrame still points to the lazily computed object:

```python
# 不要这样
client.persist(df)  # 持久化操作不会改变原始数据对象

# 推荐这样做
df = client.persist(df)  # 覆盖旧有数据对象
```

__Repartition the data to reduce computational overhead__

A Dask DataFrame can be split into many Pandas DataFrames. These are sometimes called “partitions”, and you usually need to determine the number of partitions yourself. For example, you can determine it based on the number of CSV files to read. However, as filtering and joining operations change the size of the data over time, it is wise to reconsider the number of partitions you need. Too many or too few partitions both incur computational cost.

Partitions should fit comfortably in memory (less than one GB), but there shouldn't be too many of them either. Every operation on every partition requires a few hundred microseconds of handling by the central scheduler. If there are thousands of tasks that are each barely noticeable, it's best to reduce the number of tasks as much as possible.

A common situation is loading a large amount of data into reasonably sized partitions (Dask's default is also a good choice), and then filtering the dataset down from its original state to a smaller set. At that point it is wise to combine the many small partitions into one larger partition. You can do this with the `repartition` method:

```python
df = dd.read_csv('s3://bucket/path/to/*.csv')
df = df[df.name == 'Alice']  # 仅有原数据的1/100
df = df.repartition(npartitions=df.npartitions // 100)

df = df.persist()  # 如果是在一个分布系统中的话
```

This helps reduce computational overhead and improve the efficiency of Pandas' vectorized operations. This is especially necessary when each data partition is around 100 MB.

In addition, reducing the number of partitions before reprocessing the data is helpful, because reprocessing generates `n log(n)` tasks depending on the number of partitions. A DataFrame with fewer than 100 partitions is easier to handle than one with tens of thousands of partitions.

__Joins__

Depending on the situation, joining two DataFrames can be very expensive or very cheap. The computational cost is very small in the following cases:

1. Joining a Dask DataFrame with a Pandas DataFrame
2. Joining a Dask DataFrame with another single-partition Dask DataFrame
3. Joining a Dask DataFrame through its index

On the other hand, the following case is also expensive:

1. Joining Dask DataFrames through a column rather than the index

Cases involving data shuffles are expensive. That's okay—Dask DataFrame can do the job well—but it costs more than typical linear operations:

```python
dd.merge(a, pandas_df)  # 快速
dd.merge(a, b, left_index=True, right_index=True)  # 快速
dd.merge(a, b, left_index=True, right_on='id')  # 半快半慢
dd.merge(a, b, left_on='id', right_on='id')  # 慢
```

For more detailed information, see [Joins](https://docs.dask.org/en/latest/dataframe-joins.html).

__Store data in the Apache Parquet format__

HDF5 is the conventional choice for Pandas users who demand high performance. We encourage Dask DataFrame users to instead use the Parquet format to [store and load data](https://docs.dask.org/en/latest/dataframe-create.html). [Apache Parquet}(https://parquet.apache.org/) is a columnar binary format that is easy to split into multiple files (which makes it easier to load), and is also a bit easier to work with than HDF5 (from the library's perspective). It is also a common format used by other big data systems (such as [Apache Spark](https://spark.apache.org/) and [Apache Impala](https://impala.apache.org/)), so interacting with other systems is much easier as well:

```python
df.to_parquet('path/to/my-results/')
df = dd.read_parquet('path/to/my-results/')
```

Dask supports reading Parquet files using different Python engines for the Apache Parquet format:

```python
df1 = dd.read_parquet('path/to/my-results/', engine='fastparquet')
df2 = dd.read_parquet('path/to/my-results/', engine='pyarrow')
```

These libraries can be installed as follows:

```bash
conda install fastparquet pyarrow -c conda-forge
```

[fastparquet](https://github.com/dask/fastparquet/) is based on Python and implemented with the [Numba](https://numba.pydata.org/) Python-to-LLVM compiler. PyArrow is part of the [Apache Arrow project](https://arrow.apache.org/) and [uses a C++ implementation of Apache Parquet](https://github.com/apache/parquet-cpp).

#### (2) Some other notes and explanations

__Dask + Numba:__

Dask mainly handles data reading and some computation problems. If you need more complex (and faster) computational support—for example, assistance from Nvidia CUDA or AMD ROC—you can add [Numba](https://numba.pydata.org/), and in some cases the overall computation time will be much shorter and things will work more smoothly.

Of course, I don't yet have a good criterion for when to use this combination; I usually only try it when I'm not satisfied with the computation speed. Also, I haven't been using Dask for very long, so with more experience I may get a better idea of when I need to use this combination.

__Python Launcher for Windows:__

Because I have many versions of Python installed on my computer, I have to use this program to manage which version is used. This launcher seems to have appeared after Python 3.3; if you have many versions installed on Windows, this launcher really is quite necessary.

Below is how to use the `py` launcher. It mainly has two parts: selecting the corresponding Python version, and running Python on the selected version. So when I want to install a package for a specified Python version, I can install it uniformly through `py` without worrying about whether the pip I'm calling is suitable for the current Python version. The only downside is that the command is a bit longer (`py -3.6 -m pip install dask`), so overall, using py to launch Python is easier to handle, and it also supports all of Python's own command-line arguments.

For more information, see [Python Launcher for Windows](http://docs.python.org/3/using/windows.html#launcher). Below is the help documentation for the Python launcher.

```bash
PS > py -h
Python Launcher for Windows Version 3.8.150.1013

usage:
C:\Windows\py.exe [launcher-args] [python-args] script [script-args]

Launcher arguments:

-2     : Launch the latest Python 2.x version
-3     : Launch the latest Python 3.x version
-X.Y   : Launch the specified Python version
     The above all default to 64 bit if a matching 64 bit python is present.
-X.Y-32: Launch the specified 32bit Python version
-X-32  : Launch the latest 32bit Python X version
-X.Y-64: Launch the specified 64bit Python version
-X-64  : Launch the latest 64bit Python X version
-0  --list       : List the available pythons
-0p --list-paths : List with paths

The following help text is from Python:

usage: C:\Users\1\AppData\Local\Programs\Python\Python38\python.exe [option] ... [-c cmd | -m mod | file | -] [arg] ...
Options and arguments (and corresponding environment variables):
-b     : issue warnings about str(bytes_instance), str(bytearray_instance)
         and comparing bytes/bytearray with str. (-bb: issue errors)
-B     : don't write .pyc files on import; also PYTHONDONTWRITEBYTECODE=x
-c cmd : program passed in as string (terminates option list)
-d     : debug output from parser; also PYTHONDEBUG=x
-E     : ignore PYTHON* environment variables (such as PYTHONPATH)
-h     : print this help message and exit (also --help)
-i     : inspect interactively after running script; forces a prompt even
         if stdin does not appear to be a terminal; also PYTHONINSPECT=x
-I     : isolate Python from the user's environment (implies -E and -s)
-m mod : run library module as a script (terminates option list)
-O     : remove assert and __debug__-dependent statements; add .opt-1 before
         .pyc extension; also PYTHONOPTIMIZE=x
-OO    : do -O changes and also discard docstrings; add .opt-2 before
         .pyc extension
-q     : don't print version and copyright messages on interactive startup
-s     : don't add user site directory to sys.path; also PYTHONNOUSERSITE
-S     : don't imply 'import site' on initialization
-u     : force the stdout and stderr streams to be unbuffered;
         this option has no effect on stdin; also PYTHONUNBUFFERED=x
-v     : verbose (trace import statements); also PYTHONVERBOSE=x
         can be supplied multiple times to increase verbosity
-V     : print the Python version number and exit (also --version)
         when given twice, print more information about the build
-W arg : warning control; arg is action:message:category:module:lineno
         also PYTHONWARNINGS=arg
-x     : skip first line of source, allowing use of non-Unix forms of #!cmd
-X opt : set implementation-specific option
--check-hash-based-pycs always|default|never:
    control how Python invalidates hash-based .pyc files
file   : program read from script file
-      : program read from stdin (default; interactive mode if a tty)
arg ...: arguments passed to program in sys.argv[1:]

Other environment variables:
PYTHONSTARTUP: file executed on interactive startup (no default)
PYTHONPATH   : ';'-separated list of directories prefixed to the
               default module search path.  The result is sys.path.
PYTHONHOME   : alternate <prefix> directory (or <prefix>;<exec_prefix>).
               The default module search path uses <prefix>\python{major}{minor}.
PYTHONCASEOK : ignore case in 'import' statements (Windows).
PYTHONIOENCODING: Encoding[:errors] used for stdin/stdout/stderr.
PYTHONFAULTHANDLER: dump the Python traceback on fatal errors.
PYTHONHASHSEED: if this variable is set to 'random', a random value is used
   to seed the hashes of str and bytes objects.  It can also be set to an
   integer in the range [0,4294967295] to get hash values with a
   predictable seed.
PYTHONMALLOC: set the Python memory allocators and/or install debug hooks
   on Python memory allocators. Use PYTHONMALLOC=debug to install debug
   hooks.
PYTHONCOERCECLOCALE: if this variable is set to 0, it disables the locale
   coercion behavior. Use PYTHONCOERCECLOCALE=warn to request display of
   locale coercion and locale compatibility warnings on stderr.
PYTHONBREAKPOINT: if this variable is set to 0, it disables the default
   debugger. It can be set to the callable of your debugger of choice.
PYTHONDEVMODE: enable the development mode.
PYTHONPYCACHEPREFIX: root directory for bytecode cache (pyc) files.
```

__Error messages__

I often use “pretty_errors” to make error messages look nicer. You just need to install it and import it ([installation guide](https://github.com/onelivesleft/PrettyErrors)): `import pretty_errors`. Then, when an error occurs, you'll see these nicer error messages.
