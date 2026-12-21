---
title: "Neo4j and Knowledge Graphs — Part 2"
description: "An introduction to Cypher and its basics—more a way of organizing my thoughts than a proper tutorial."
date: 2020-03-24T16:30:21+08:00
lastmod: 2020-03-24T16:30:21+08:00
draft: false
categories: ["Notes"]
tags: ["Neo4j", "Cypher", "Knowledge Graph", "Graph Database"]
summary: "This post gathers Cypher's basic syntax and querying ideas—covering common operations such as matching, filtering, paths, and aggregation—and notes some lessons on tuning and avoiding pitfalls."
series: "Neo4j and Knowledge Graphs"
seriesOrder: 2
seriesGroup: "Notes"
cover:
  image: "images/posts/Neo4j_and_KnowlegheGraphs_Cypher/featured-image.jpg"
---

### Note List

1. [Neo4j and Knowledge Graphs — Part 1: Rambling, Installation, and Design Ideas](https://lyzhang.me/en/neo4j_and_knowleghegraphs/)
2. Neo4j and Knowledge Graphs — Part 2: Cypher Basics
3. [Neo4j and Knowledge Graphs — Part 3: Building the Data Foundation](https://lyzhang.me/en/neo4j_and_knowleghegraphs_data/)
4. [Neo4j and Knowledge Graphs — Part 4: Initial Application Patterns](https://lyzhang.me/en/neo4j_and_knowleghegraphs_application/)

### (0) Introduction

Getting anywhere with Neo4j means you have to get Cypher going. Without it, many basic operations can't be carried out. From this angle, this part mainly records the following:

1. How to use Cypher
2. How to work with Neo4j in Python
3. Building the capabilities I need with basic tools

I originally wanted to translate the Basic section of the official Cypher documentation directly, but I felt I probably wouldn't have time anytime soon, so I'll leave it for later if I have time—if I remember. So the getting-started-with-Cypher part is my own thoughts and reflections. There's also some grumbling about the neo4j Python package and an introduction to using it; its official documentation is quite rough, so I'll write a little more detail on how to use the neo4j package, also so that I don't forget.

Because the official package really isn't very pleasant to use. After all, the neo4j package is still based on working with Cypher. Though there's the py2neo community package, many new features aren't implemented, which makes it tiring to use sometimes; and I only use a small part of it anyway, so building my own wheel should be better than using an off-the-shelf one.

### (1) Getting Started with Cypher

As a graph database, Neo4j has just two basic elements in total: nodes and relationships. So getting started with Cypher is much simpler. By comparison, once you've mastered some commonly used key syntax, the basic problems won't be much trouble.

**1.1 Nodes**

In Neo4j, `( )` is used to mark something as a node (a pair of parentheses). How do you specify which node? And how do you specify what kind of node? You can list them simply as follows:

```Cypher
() //匿名节点
(n) //任意节点n
(:Person) //匿名且为Person类型的节点
(p:Person) //任意为Person类型的节点p
```

That is, any node in Cypher syntax has four default components: marker, variable, indicator, and label. `()` is the marker, indicating that this is a node; `:` is an indicator, showing that what follows is a label—that is, what type the node is. The label and variable are separated by `:`; when there's no `:`, it's just a variable. Also, in the short Cypher snippet above, `//` is a comment marker, and everything after it is a comment.

Once a node can be designated, individual nodes are distinguished by their properties. Node properties are specified by `{}`. For example, `(n:Person {name:"Sidney Zhang", age:35, gender:"man"})` represents a Person-type node with variable n and three properties—name, age, and gender—each with its corresponding value.

**1.2 Relationships**

In a graph database, connections between nodes are also basic elements of the graph: relationships. In Neo4j, these relationships are called representing relationships (Representing Relationships). In other words, they are direct relationships that can be drawn, and they generally need directionality. The basic notation uses arrows in two directions to represent them: `-->`, `<--`.

In detailed representation, it's basically the same as for nodes:

```cypher
(n:Person {name:"Sidney Zhang"})-[r:LOVE]->(m:Person {name:"Jossitix Z"})
(n:Person {name:"Sidney Zhang"})-[:LOVE]->(m:Person)
(n:Person)-[rel]->(m:Person)
(n:Person)-[rel]-(m:Person)
```

For relationships, there's no scenario where I'd use an anonymous relationship. After all, for relationships, specifying what kind of relationship it is helps much more with querying and analysis.

Similarly, relationships can also carry properties. For example, `()-[:WATCH {times:4, duration:1203, duration_unit:"s"}]->()` indicates a watch (WATCH) relationship, where it was watched 4 times for a duration of 1203 seconds.

In summary, nodes and relationships are really the definition of the most basic elements of a graph database. Both consist of four parts: a variable expression, an identity expression, a label mark, and a separator indicator. They are expressed in different patterns for different element types.

**1.3 Creating**

Creating a node or a relationship is done in Neo4j using the `CREATE` keyword.

```cypher
CREATE (p:Person {name:"Sidney Zhang"})
CREATE (p:Person {name:"Jossitix Z"})

MATCH (sidney:Person {name:"Sidney Zhang"})
MATCH (jossitix:Person {name:"Jossitix Z"})
CREATE (sidney)-[r:LOVE {married:date(YEAR=2013)}]->(jossitix)
```

The basic patterns are much the same, with one difference: when creating a relationship, you need to look up the corresponding nodes first and then create the relationship; otherwise it's easy to create duplicate nodes.

Creating nodes and relationships at the same time is also possible: first specify the variables for the nodes being created, then create the relationship:

```cypher
CREATE (me:Person {name:"Sidney Zhang"})
CREATE (tom:Person {name:"Tom Z."})
CREATE (me)-[rel:FRIEND]->(tom)
```

Still, you need to watch out for creating duplicate nodes, so personally I feel looking up first and then creating the relationship is the safer pattern.

**1.4 Querying / Pattern Matching**

I think querying with Cypher is a kind of pattern matching—completely different from SQL's logic, but at least from the graph perspective, pattern matching can traverse graph data better. A precise relational model can also achieve this, and efficiency isn't what I'm concerned about most right now. In any case, the core of querying in Neo4j is really pattern matching, with various database computations built on top of it. The earlier example of looking up data and then creating relationships is one case.

In Neo4j, pattern matching means matching the data that corresponds to the described structure and assigning the results to the given variables.

```cypher
MATCH (a:Person {name:"x-man"})-[r]-(x) RETURN a,r,x
```

`RETURN` simply returns the results. It's not just about matching well and recording the corresponding variables; overall, it's similar to SQL column names. In my experience, Cypher's syntax feels more oriented toward expressing intuitive meaning.

To make it more complex, adding some restrictions on top of pattern matching uses the `WHERE` keyword, just as in SQL. We can change the previous `MATCH...RETURN` structure to:

```
MATCH (a:Person)-[r]-(x)
WHERE a.name = "x-man"
RETURN a,r,x
```

With WHERE conditions, more complex matching patterns can be built. Pattern matching done only in MATCH, I think, should be called exact matching; when you need range characteristics, fuzzy characteristics, and so on, matching with the WHERE keyword is more flexible and easier to use, because WHERE usage here is also closer to SQL syntax. However, Cypher also has some uniquely powerful keywords, such as `STARTS WITH` (starts with certain letters), `ENDS WITH` (ends with certain letters), `CONTAINS` (contains certain letters), `NOT` (is not), `exists()` (exists [property, relationship, etc.]), `IN` (in a certain sequence), and many other similarly meaningful keywords. Below is another way to match text at the start:

```
MATCH (p:Person)-[r]-(x:Person)
WHERE p.name =~ 'Sidn.*'
RETURN p,r,x
```

**1.4 Updating**

It's also based on the nodes or relationships matched by MATCH, updating the relevant data accordingly. Normally when we think of updating, we think of a keyword like UPDATE, but in Cypher, you match the data you need and then use `SET` to update it; intuitively, this seems easier to understand.

```
MATCH (p:Person {name:"Sidney Zhang"})
SET p.Gender = "male"
```

Whether you also need `RETURN` is really just a choice of whether you want to check the result.

**1.5 More Content**

For how to use Cypher, you can refer to the official [Cypher guide](https://neo4j.com/developer/cypher-style-guide/) and the [officially recommended style guide](https://github.com/opencypher/openCypher/blob/master/docs/style-guide.adoc).

You can also study the [official Cypher manual](https://neo4j.com/docs/cypher-manual/4.0/).

### (2) Getting Started with the Neo4j Python Package

Using the Python package isn't really complicated; it's not much different from any ordinary package. The `Neo4j` package itself is a Python expression of Cypher Shell, so as long as you understand Cypher, using it isn't hard.

**2.1 Installation**

I think installing directly with `pip` is fine: `pip install neo4j`. Neo4j has officially released many versions of its Python driver. Besides the official and community ones, I personally prefer the latest official Python driver, and then develop an API that suits my own habits based on that driver.

I don't think any special setup is needed; choosing a domestic mirror for the download might be faster. Otherwise there's really nothing else worth specially noting in the installation part.

To check whether the installation succeeded, just open Python and type:

```python
> from neo4j import GraphDatabase
```

If the installation went normally, generally no error will appear.

**2.2 Logging In to the Graph Database**

To log in to the graph database, you first need to confirm your user, password, and URL.

Generally, the only user in the Community version of Neo4j is `neo4j`. As for the password, you'll be asked to change it the first time you log in to the web manager. As for the URL, because Python connects via the bolt protocol, you need to carefully check the database's bolt address and port. So, generally speaking, the login pattern is as follows:

```python
uri = "bolt://localhost:7687"
driver = GraphDatabase.driver(uri, auth=("neo4j", "#password#"))
```

**2.3 Using Cypher**

The basic pattern of the official driver is to turn queries into network interactions—that is, every query is a dialogue with the server. So the prerequisite for running is to build a basic interaction channel—a SESSION. Once the server is connected, handling it is very simple:

```python
dialog = driver.session()
```

Because what the official driver handles is still Cypher-based, you hand the query to the server locally, then get the results back:

```python
result = dialog.run("MATCH (a)-[r]-(b) RETURN a,r,b")
```

But according to the official documentation, the result obtained through Python is `StatementResult`. I searched the official site for quite a while, and I feel this StatementResult should be what's called `BoltStatementResult` in Consuming Result:

> Every time Cypher is executed, a BoltStatementResult is returned.
> 
> Every time Cypher is executed, a BoltStatemmentResult is returned.

However, this result can generally be treated as a mix of a Python list and a Python dict. You can consult the [official documentation](https://neo4j.com/docs/api/python-driver/current/results.html) for how to process it.

### (3) Building the Processing Tools I Need Right Now

The tools I need were actually briefly explained earlier. Most importantly, I need the four functions: create, update, query, and delete.

Creating a node and creating a relationship are similar; the difference is that creating a relationship requires querying the corresponding nodes. So there are two creation functions, one for nodes and one for relationships:

```python
# CREATE NODE
def newNode(name, type, values = None):
    dialog = """
    CREATE (a:$type {name:$name})
    RETURN a
    """
    anode = doCypher(dialogg, name, type)
    updateNode(anode, values)

# CREATE RELATIONSHIP
def newRelation(nType,rType,nValues,rValues):
    xNodes = matchnode(nType, nValues)
    createRelationship(xNodes, rType, rValues)
```

The update operation also follows the relationship-creation pattern—MATCH first, then SET: `def update(mode,type, values)`. Deletion works the same way. What's different is querying, because what a query needs to define is more complex.

What does a general query need? First, what to query—nodes or relationships; second, under what conditions to query; and finally, what results to obtain. So at least two query modes are needed, one for nodes and one for relationships. But I'm not trying to completely scatter Cypher's structure across function construction. So in the overall design, I want to change this pattern of creating nodes or relationships: first separately build abstractions for nodes and relationships, and then the overall query design becomes much simpler. This also allows for unity at a more abstract structural level.

```python
class node_kg(object):
    def __init__(self, session, type):
        pass
    def new(self, name):
        pass
    def getNodes(self, byValue = None, condition = None):
        pass
    def contentNodes(self, byValue = None, condition = None, selection = None):
        pass
    @staticmethod
    def update(cls, type, byValues, newValues):
        pass
class relationship_kg(object):
    def __init__(self, session, type, node_a = None, node_b = None):
        pass
    def new(self,name):
        pass
    def getRelationship(self, byValue = None, condition = None):
        pass
    def contentRelationships(self, byValue = None, condition = None, selection = None):
        pass
    @staticmethod
    def update(cls, type, nodes, byValues, newValues):
        pass
class KGDatabase(object):
    def __init__(self, username, password):
        pass
    def search(self, type, byValue = None, condition = None, selection = None):
        if type in self.nodeTypes :
            pass
        elif type in self.relaTypes :
            pass
    # def .. .. ..
```
