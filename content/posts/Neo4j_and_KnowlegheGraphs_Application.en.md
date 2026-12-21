---
title: "Neo4j and Knowledge Graphs — Part 4"
description: "I only want to say a few casual words about applications; there isn't much substance, so feel free to skip it. I just wanted to round out the series. There are many omissions—I hope you'll forgive me…"
date: 2021-06-15T16:30:21+08:00
lastmod: 2021-06-15T16:30:21+08:00
draft: false
categories: ["Notes"]
tags: ["Neo4j", "Cypher", "Knowledge Graph", "Graph Database"]
summary: "As the finale of the series, this post briefly describes the initial ways of applying the knowledge graph, including query encapsulation, common scenarios, and the limitations encountered during implementation."
series: "Neo4j and Knowledge Graphs"
seriesOrder: 4
seriesGroup: "Notes"
cover:
  image: "images/posts/Neo4j_and_KnowlegheGraphs_Application/featured-image.jpg"
---

### Note List

1. [Neo4j and Knowledge Graphs — Part 1: Rambling, Installation, and Design Ideas](https://lyzhang.me/en/neo4j_and_knowleghegraphs/)
2. [Neo4j and Knowledge Graphs — Part 2: Cypher Basics](https://lyzhang.me/en/neo4j_and_knowleghegraphs_cypher/)
3. [Neo4j and Knowledge Graphs — Part 3: Building the Data Foundation](https://lyzhang.me/en/neo4j_and_knowleghegraphs_data/)
4. Neo4j and Knowledge Graphs — Part 4: Initial Application Patterns

A lot of time has passed, and it's been a long while since I last updated. Mainly because I had other things to do again.

Still, one should finish what one starts—so it's better to end this as soon as possible, right? The last two parts are a bit simpler. That's the gist of it; I don't mind that they're a little rough.

### (1) Forms of Application

Mainly used for search, related recommendations, special-feature production, and user profile generation.

For search, the application is simply to combine the user's search keywords with graph information to match and rank the user's possible intentions. This is a direct application. A more complex one is related recommendations: the appeal of content to users can be represented, on top of the content's own tags, through user behavior, and then the real relationships in the knowledge graph are constructed to weight the value of the tags, forming a more plausible ranking—this counts as an indirect application pattern.

Recommendation is one of my current day-to-day duties. Using the knowledge graph for bias correction is the direction I'm currently taking. Exposure bias is very hard to eliminate. Traditional approaches use inverse propensity scores or build reinforcement learning and the like, but media users' feedback on these methods is not significant—at least, the change in click-through rate is not significant. That's why I tried using the knowledge graph to do one more step of bias correction in the matrix factorization stage together with propensity scores, incorporating the information contained in the knowledge graph, and also to expand the associations between content.

As for special-feature production, it's the main aspect of intelligent marketing. Generating dedicated special features for users in a targeted way should be a step-by-step intelligent effort jointly accomplished based on the knowledge graph and intelligent recommendation.

User profile generation is much simpler. It's simply reproducing a user's behavior as a walk on the knowledge graph to form the user's own unique walk graph; combined with bias correction, that's the user's raw personal profile. There's not much technical substance to it—it only counts as an application of user behavior and the knowledge graph.

### (2) Creating Application Patterns

All application goals unfold around extracting from the knowledge graph. For searching entities themselves, Python is used to query Neo4j directly; the resulting subgraph is then differentiated based on the scenario.

So there's no special pattern about which I can write anything impressive.

……

### A Strong Start and a Weak Finish

Strong up front, but a letdown at the back…

Because there was too little happening and no time to summarize properly, please just make do with it… Please don't hit me, everyone…
