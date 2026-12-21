---
title: "Neo4j and Knowledge Graphs — Part 1"
description: "You have to keep accumulating something new. Neo4j, for instance. Knowledge graphs, for instance. These are my study notes. I hope you'll forgive any mistakes."
date: 2020-03-05T16:30:21+08:00
lastmod: 2020-03-05T16:30:21+08:00
draft: false
categories: ["Notes"]
tags: ["Neo4j", "Cypher", "Knowledge Graph", "Graph Database"]
summary: "With the need to bring knowledge graphs into the media business at work, the author documents learning Neo4j from scratch. This installment covers environment preparation, installation and configuration, and the initial data model design."
series: "Neo4j and Knowledge Graphs"
seriesOrder: 1
seriesGroup: "Notes"
cover:
  image: "images/posts/Neo4j_and_KnowlegheGraphs/featured-image.png"
---

### The Rambling Begins at the Very Beginning

Over the past year I've been busy with one thing or another, without any time at all to summarize for myself. Everything always feels so rushed—I don't know if it's just my imagination, but time really does feel like it's running short, more and more so.
Am I just getting older? Or am I simply under too much pressure?

Right now, the company's business doesn't actually need knowledge graphs, but the higher-ups want one: they want to apply knowledge graphs to real business, and not in the sense of a simple research project. That surprised me quite a bit.
Generally, when people consider knowledge graph applications directly, it's mostly in fields like search, literature, medicine, and intelligent recommendation, and these fields have plenty of mature application solutions. But in my current industry (media), the only thing that seems to connect directly is search,
and even that isn't the kind of application the leadership wants.

Racking my brain, I wrote up a proposal, and then I had to actually implement it. All on my own…

Alright, I'll record the whole process of implementing it here and put it together as a kind of notes. That's how this blog post came about.
I don't know whether I'll write more later, but I'll still record as much as I can, for the record and to organize my own knowledge.

Let me write my notes from two perspectives: Neo4j and knowledge graphs themselves. This won't cover the final implementation plan; it'll cover some technical implementations and tips.

So there are bound to be errors, omissions, and shortcomings. Please bear with me, and I welcome your corrections.

### Note List

1. Neo4j and Knowledge Graphs — Part 1: Rambling, Installation, and Design Ideas
2. [Neo4j and Knowledge Graphs — Part 2: Cypher Basics](https://lyzhang.me/en/neo4j_and_knowleghegraphs_cypher/)
3. [Neo4j and Knowledge Graphs — Part 3: Building the Data Foundation](https://lyzhang.me/en/neo4j_and_knowleghegraphs_data/)
4. [Neo4j and Knowledge Graphs — Part 4: Initial Application Patterns](https://lyzhang.me/en/neo4j_and_knowleghegraphs_application/)

### Installation and Configuration

Downloading Neo4j in China is genuinely hard. At home I can barely manage it on a 300M connection, but at the company all employees share 200M of bandwidth, so downloading becomes a big problem. Fortunately, I found this:

**[Index of Neo4j mirrors](http://doc.we-yun.com:1008/doc/)**

Or: [neo4j](https://we-yun.com/index.php/blog/releases-56.html)

It has downloads for almost every Neo4j version. The key point is that the speed is good; I don't know who provides it, but it's really a very useful download mirror.

As for the actual installation, it has to be split into two parts: one is Java, and the other is Neo4j. Interestingly, from what I experienced installing on Ubuntu, Neo4j 4.0.0 supports Java JDK 11 and does not support the newer JDK 13. So please install Java JDK 11 for now:

[Java SE Downloads](https://www.oracle.com/java/technologies/javase-downloads.html)

Download the version you need from here, then install it. For Linux, installing via the official website means you can download the "Linux Compressed Archive" package to your installation directory (for example, `\usr\local\JVM`), extract it, and then add the environment variables to your terminal configuration—assuming the default terminal is ZSH:

```zsh
$ vim ~/.zshrc

export  JAVA_HOME=/usr/local/jvm/jdk11.0.6
export  CLASSPATH=.:$JAVA_HOME/lib:$JRE_HOME/lib:$CLASSPATH
export  PATH=$JAVA_HOME/bin:$JRE_HOME/bin:$PATH
export  JRE_HOME=$JAVA_HOME/jre

$ source ~/.zshrc
```

Of course, on Linux it may be easier to install directly with the package manager. Most distributions now include OpenJDK 11; for Ubuntu, for example, it's `sudo apt-get install openjdk-11-jdk`. According to Oracle, Oracle Java JDK and OpenJDK are the same, so there's no need to worry about compatibility.

Then install Neo4j, which is likewise not complicated.

There are at least two options for using Neo4j. Most people recommend Community: it's free and easy to install. Another option is the official Desktop application, which is also a good choice on Windows or macOS. However, Desktop isn't free; it includes a trial of the Enterprise edition for one year. If you only expect to use it for a year and aren't using Linux, then it's a very good choice too.

In the Desktop version of Neo4j, the graph database engine can be installed as needed. At first I thought this was quite interesting, but in actual use it becomes a bit hard to choose, because in practice I didn't feel any substantial difference between the versions.

Following my usual principle, I just chose the current latest version to install—that is, I downloaded and installed Neo4j 4.0.0.

For the Community version of Neo4j, once you've downloaded and extracted it, it's ready to use; as long as Java is configured properly, there are basically no problems. Going further, if you need the system to start the graph database service automatically, that's relatively simple on Arch Linux. First add the necessary environment variables:

```zsh
$ vim ~/.zshrc

export NEO4J_HOME=/usr/local/neo4j/
export PATH=$PATH:$NEO4J_HOME/bin/

$ source ~/.zshrc
```

On the other hand, you also need to deal with Linux's file limit so that errors don't occur during queries. This is also an official Neo4j requirement. First, determine whether you need to change it:

```zsh
$ ulimit -n
1024
```

If the result is less than 60000, you need to change the file limit. The permanent change is as follows:

```zsh
$ sudo vim /etc/security/limits.conf
password: 

*       hard        nofile      65535
*       soft        nofile      65535
```

Save, then reboot the machine for it to take effect. Next—this is optional—if you need more graph algorithm support, you'll also need to install [apoc](https://neo4j.com/developer/neo4j-apoc/) (apoc = Awesome Procedures on Cypher). In plain terms, it's Neo4j's stored-procedure library; it exists as a Neo4j plugin, so it isn't included in the basic installation.

Installing it is also simple: just download it from the corresponding location into the `$NEO4J_HOME/plugins` folder. I used `wget` to download it, though other methods work too. Then we need to revise some Neo4j settings:

```zsh
$ vim $NEO4J_HOME/conf/neo4j.conf

# 修改以下内容：
dbms.directories.import=import
dbms.memory.heap.initial_size=512m
dbms.memory.heap.max_size=1g
dbms.memory.pagecache.size=512m
dbms.connectors.default_listen_address=0.0.0.0
dbms.read_only=false
dbms.security.procedures.unrestricted=apoc.*
```

After saving, the basic configuration is done. What's needed next is to add Neo4j to systemd's startup lineup, to ensure the Neo4j service starts smoothly every day.

The first step in creating the service is, in `/etc/systemd/system`, to create a new `neo4j.service` unit file; the best solution is to use `sudo systemctl edit neo4j.service --full --all`:

```vim
[Unit]
Description=neo4j
After=network.target remote-fs.target nss-lookup.target

[Service]
Type=forking
ExecStart=/home/neo4j/bin/neo4j start
ExecReload=/bin/kill -s HUP $MAINPID
ExecStop=/home/neo4j/bin/neo4j stop
PrivateTmp=true
User=root

[Install]
WantedBy=multi-user.target
```

Don't forget to change the permissions on `neo4j.service`:

```zsh
$ sudo chmod 754 neo4j.service
```

Refresh systemctl's configuration, and then you can create the corresponding auto-start service:

```zsh
$ sudo systemctl daemon-reload
$ sudo systemctl start neo4j
$ sudo systemctl enable neo4j
```

For using `systemctl`, you can refer to [Ruan Yifeng's introductory tutorial](http://www.ruanyifeng.com/blog/2016/03/systemd-tutorial-part-two.html). Also, for an introduction to apoc, take a look at [Neo4j_APAC](https://me.csdn.net/GraphWay)'s posts ([1](https://blog.csdn.net/graphway/article/details/78957415), [2](https://blog.csdn.net/GraphWay/article/details/78986957), [3](https://blog.csdn.net/GraphWay/article/details/79083135)). Although they are from 2017, there's still a lot worth learning from them.

### Design Thoughts and Approach

Here I'll briefly introduce some of my thoughts and feelings about knowledge graphs. The most important thing, of course, is how the company's knowledge graph is designed.

When people generally speak of knowledge graphs, they're already built—like [CN-DBpedia](http://kw.fudan.edu.cn/apis/cndbpedia/). But this time it's different: I need to build one myself, which involves the question of how to abstractly construct a knowledge graph. Fortunately, most of the company's data is stored and built on relational databases, which eases my burden of building it myself to some extent. But cleaning the data isn't something I can handle simply right now. There is, however, an alternative solution: directly use other people's results. Unfortunately, most knowledge graphs still require authorization for commercial applications. This means that for structured data that's easy to crawl, I combine multiple sources to construct and calibrate it, while for single-source data, I take the company's data as authoritative. But I think this manual calibration process will be indispensable in the future—human effort is still far better than machines at dealing with this kind of messy real-world data.

Thanks to this convenience, the data I mainly need to process is transformed, semantically speaking, into relational data that already has relationships. At this point I suddenly thought of Tencent's knowledge graph construction tool: what it needs is relational data, then people manually add relationships, and then a knowledge graph is built on a relational database. This is similar to the problem I'm facing now. In fact, it's about finding a simple processing pattern within the existing state of knowledge storage. It's quite a shortcut, and there isn't much technical substance to it.

Back to my problem: what we need to build is a knowledge graph of audio and video that includes user behavior. This is more targeted than most existing open-source knowledge graphs, with the targeting mainly reflected in two aspects: emphasis on objects and emphasis on orientation. As for objects, it covers only audio and video and the users of our company who are related to them. And its orientation is toward our company's own knowledge graph needs.

In the real world, audio and video cover a very wide range. Roughly speaking, tens of thousands of new pieces of content are produced every day. What we face here is limited to the audio and video that the company owns the copyright to, so the scope immediately narrows a great deal. To expand the application scope of the data, two things need to be done: add data on recently popular audio-visual content, and data on popular actors. As for user behavior, it's still an extension of existing audio-visual content. (So the company's audio-visual knowledge graph should be called a vertical-domain knowledge graph, right?)

So, following this logic, a person (Person) is a type of node; it can be used to record actors as well as users, since in essence they are all Person. Similarly, whether music or TV programs, they are all a type of audio-visual product, differing only slightly in details, and they can all belong to their respective artistic categories—for example, music and film can be two different categories. It's also based on this kind of abstraction that we can define the following basic entity concepts:

1. Person: a person, one of the basic entities;
2. Group: domain/group, an abstract concept used to distinguish basic entities;
3. Appearance: audio-visual content, one of the basic entities and the core concept of the main knowledge graph;
4. Genus: category, an abstraction distinct from group; in plain terms it's a tag, but not entirely the same as what usually counts as a tag in business. A category emphasizes the derivation relationships between categories; only terminal categories are associated with entities—that is, it has self-association;
5. Company: a company, the representative of a certain abstract group—for example, the owner of a copyright. It generally isn't an individual source; authorization is realized through the company as a group. One of the basic entities.

Based on these basic entities, a basic relationship model can easily be constructed:

1. derive: derivation, mainly existing between Genus nodes, used to represent the subordinate relationships between Genus nodes;
2. originate: belongs to, or "comes from", mainly used for the division between basic entities and Group;
3. natural-relationship: naturally existing relationships
   - copyright: copyright authorization, marking the source of authorization for audio-visual content;
   - play: act in/perform/play, one of the most basic Person-Appearance relationships;
   - sing: sing, one of the most basic Person-Appearance relationships;
   - watch: watch, one of the most basic Person-Appearance relationships;
   - director: director;
   - scenarist: screenwriter;
   - compose: compose;
   - music: music in film and television works;
   - producer: supervising producer;
   - staff: other crew members;
   - issue: release.

Beyond these entities and relationships, everything else can be defined as a property. For audio-visual content, there's another interesting question: how should time be handled? Here I count everything time-related uniformly as property content. So while I'm at it, I can summarize the following properties:

* name: name, the basic property of an entity;
* birthday: birthday, a basic property of Person;
* gender: gender, a basic property of Person;
* role: role;
* function: function—besides work functions (such as finance, casting director, etc.), it also indicates musical attributes (interlude, theme song, ending song, etc.) as well as other related capabilities;
* issuedate: release date;
* premieredate: premiere date;
* firsttime: first time watched;
* lasttime: last time watched;
* totaltimes: total watch count;
* totallangs: total watch duration;
* from: source—user source, source of the original work, etc.;
* duration: duration;
* totalepisodes: total number of episodes;
* subtitle: subtitle;
* …………

Among these, release date and premiere date exist only in special positions, so they can both be written as timedate, converted to either premiere date or release date depending on where they are used. Also, the only concept above that's hard to understand is "Group—domain/group". Let me explain it a little more here: besides distinguishing users from creators, it can also distinguish content categories such as films and TV series. In other words, Group is an abstract concept; it expresses itself through the content connected by relationships.
