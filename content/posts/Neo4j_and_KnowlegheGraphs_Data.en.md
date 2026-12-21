---
title: "Neo4j and Knowledge Graphs — Part 3"
description: "A brief introduction to the data framework and basic patterns. A post written to fill in the gaps, with many omissions—I hope you'll forgive me…"
date: 2021-06-15T16:30:21+08:00
lastmod: 2021-06-15T16:30:21+08:00
draft: false
categories: ["Notes"]
tags: ["Neo4j", "Cypher", "Knowledge Graph", "Graph Database"]
summary: "This post introduces the knowledge graph's data framework and basic patterns: how to break business information into nodes and relationships, and build a usable data foundation in Neo4j."
series: "Neo4j and Knowledge Graphs"
seriesOrder: 3
seriesGroup: "Notes"
cover:
  image: "images/posts/Neo4j_and_KnowlegheGraphs_Data/featured-image.jpg"
---

### Note List

1. [Neo4j and Knowledge Graphs — Part 1: Rambling, Installation, and Design Ideas](https://lyzhang.me/en/neo4j_and_knowleghegraphs/)
2. [Neo4j and Knowledge Graphs — Part 2: Cypher Basics](https://lyzhang.me/en/neo4j_and_knowleghegraphs_cypher/)
3. Neo4j and Knowledge Graphs — Part 3: Building the Data Foundation
4. [Neo4j and Knowledge Graphs — Part 4: Initial Application Patterns](https://lyzhang.me/en/neo4j_and_knowleghegraphs_application/)

### (1) Foundations and the Framework

I actually already explained part of the framework at the very beginning—the knowledge graph's structural framework. As I see it, this framework has three advantages:

1. Easy to extend: no matter how far the scope of audio-visual data expands, it can be converted into this framework;
2. Simple to maintain: for newly added data, as long as it stays within the original categories, the data can be processed and handled directly;
3. Familiar: it aligns well with most people's understanding and abstraction of audio and video.

On the other hand, there's the foundation of the data sources. I'm actually quite sneaky here, because so many companies and organizations provide excellent open-source knowledge graphs. At the same time, the company also has corresponding catalog data for the audio-visual content in its own hands. Although this audio-visual data is extremely, extremely unreliable, at least there's a foundation. Here I'm truly super grateful to [OwnThink](https://www.ownthink.com/knowledge.html) for the knowledge graph it provides. (However, I personally still want to grumble about this open-source knowledge graph: it claims to have 1.4 billion nodes, but many of them can hardly be counted as nodes.)

All these foundations make up the basis of this work of mine.

Finally, there's the discussion of graph data versus ordinary data—also some thoughts I've had about this question at work recently. Why do we need graph representation rather than relational data representation? This is actually easy to understand: relational representation is based on further abstraction, whereas graph representation is intuitive. For the relationships between the two, a separate relationship table needs to be created for storage, corresponding to the graph's form. So often it seems that a relational database is enough to express this meaning—but that's when there's no abstraction. If we simply understand the relationships in a graph, it seems all relationships can be put into a single relationship table. From another angle, abstractions of relationships or of nodes can both be handled this way, so in the relational-data manner only two tables are needed for processing—which is a bit laughable in actual computation.

From another angle, a relationship can be regarded as a mapping, and nodes are different sets; the relationship between two sets is building a mapping between those two sets. A romantic relationship, for example, is a mapping from a set to itself. So from the perspective of functional abstraction, relationships can also be classified and thus further abstracted. That's how I designed the relationships here: reduce the number of relationships as much as possible, and use subsets to define more detailed relationship attributes. Similarly, the definition of a node is an abstraction of a set. The reason I didn't merge the two node types, Person and Company, is also for convenience of use: most of the time, the Company entity carries strong independent characteristics in the vertical audio-visual domain—for example, holding a particular copyright. So taking Company out as its own node type can reduce some of the complexity in data processing. As a result, the meaning of graph data is completely different from the definitions and extensions of relational databases. What I'm hoping for is the better abstraction capability that a graph database can embody, rather than mere record-keeping.

Last but not least, another way of organizing data is the document-style storage represented by MongoDB. Actually, this could also be made into a model like a graph database; it's just not intuitive. So using a graph database is really more about the convenience it provides than about being unique.

### (2) Data and Data Cleaning

The remaining core work is integrating external data with our own data. There are two interesting approaches to this:

1. Integrate external data with internal data based on regex matching, directly trimming away parts of the external data;
2. Organize two knowledge graphs separately (internal and external), establish associations between similar or completely identical elements in the two graphs, and finally verify the accuracy of the newly created relationships.

In the end, the approach I used was chosen from the standpoint of simplicity: the regex matching approach.

Match the content of the nodes themselves, and at the same time compare other related content of the matched nodes to decide whether to merge them into the graph formed from internal data. This process can enumerate all possibilities; it's just a bit cumbersome. During this process, I considered using a neural network to reduce the number of matching rules that need to be defined. But when generating the training data, it was almost equivalent to exhausting all possibilities, so it turned out to be somewhat redundant.

At this point, the whole neural network has roughly taken shape. Next I need to think about how to use it.
