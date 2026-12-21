---
title: "Building a Website with Hugo"
description: "A concise, ancient Hugo tutorial... Last updated 2021-07-01..."
date: 2018-04-24T22:44:21+08:00
lastmod: 2018-04-24T22:44:21+08:00
draft: false
categories: ["Notes"]
tags: ["Hugo", "Netlify", "Git", "Tutorial"]
summary: "Starting with a failed attempt at Jekyll, this post records the whole process of building a static blog with Hugo: installation, themes, content, comment configuration, and Netlify deployment. Written in 2018, some versions and practices are outdated, but the overall workflow is still worth consulting."
cover:
  image: "images/posts/make_a_blog_with_hugo/featured-image.png"
---

### Introduction

I had solemnly sworn that I would use [Jekyll](https://jekyllrb.com/) to build my personal website, but I tinkered with it for ages without any success. It was a complete and utter mess... Or is it just old age? Have I lost my feel for Jekyll's way of doing things? In any case, I struggled with it for a long time and got nowhere. After trying this and that, I finally settled on [Hugo](https://gohugo.io/) and built my own static website... Not only because Hugo is simple and easy to use, but also because on Windows it needs only a single executable. Installation is a breeze, which makes it very convenient for slacking off at work and writing blog posts.

The process of choosing Hugo also once made me secretly sigh at how important the choice of a technical path is! If it doesn't suit a "middle-aged old-timer" like me, it really won't do... And companies that don't even know what a technical path is are truly sad, because they have to go through a very, very long development process of trial and error... sigh...

### The main tools for building the site

Since it's a static website, the first idea that came to mind was a Jekyll + GitHub solution. After finally settling on Hugo, I planned to build it on top of the following open-source software (services):

- [Netlify](https://www.netlify.com/): used to provide site resolution and HTTPS links
- [Hugo](https://gohugo.io/): the technical foundation of the static website
- [GitHub](https://github.com/): the place that hosts the static website code and blog files

Why choose this setup? Simply because all three are free, and they make it easy to put together a stable static website.

### Installing the basic environment

Installing it on Fedora couldn't be simpler:

```bash
$ sudo dnf install hugo
```

Installing it on Windows is also fairly simple. Download the ZIP archive for the appropriate Windows build directly from [Hugo Releases](https://github.com/gohugoio/hugo/releases), extract it into a folder, and then add that folder to the system `PATH` variable.

With that, Hugo is basically installed. Compared with installing Hexo or Jekyll, it really is much, much simpler... So, is it installed? Testing it is simple too—just check the Hugo version:

```bash
$ hugo version
Hugo Static Site Generator V0.39.1 .....
```

### Building the site

Following the official, bare-bones [Quick Start](https://gohugo.io/getting-started/quick-start/), you use the command `hugo new site quckstart` to quickly create a new site in a folder called quickstart. The command used here is:

```bash
hugo new site [path] [flags]
```

The `[flags]` variable is rarely needed in practice; if you're interested, you can look it up with `hugo new site --help`.

In plain English, `hugo new site [place]` creates a folder named "place" in the current directory and generates the necessary files for the site. If place is a path, the site is created at that specified path. That makes it easier to understand.

For example, I created a site folder called "myblog" in the current directory. You can use the `tree` command to see the structure of our new site:

```bash
$ tree myblog
myblog
├── archetypes
│   └── default.md
├── config.toml
├── content
├── data
├── layouts
├── static
└── themes

6 directories, 2 files
```

This is an empty site. I won't go through the role of every file and folder one by one; you can learn all about them in the official [directory structure introduction](https://gohugo.io/getting-started/directory-structure/). Here I'll only cover what I consider important:

- The `themes` folder is where themes are stored. Each theme has its own folder. You can download them according to the guidance on the official site; most of them require using `git clone` to download them from GitHub.
- The `content` folder is where blog posts are stored. The `hugo new` tool provided by Hugo lets you create a new blog post very quickly.
- `config.toml` is the site-wide configuration file.

Of course, the other folders and files aren't unimportant. When you're just starting a site, you can pay a little less attention to the rest. Just find a theme you like and follow its installation instructions. As for what the other folders do, I don't think you need to understand them completely at the beginning.

### Using a theme

Speaking of themes, on the official [Themes](https://themes.gohugo.io/) page you can find almost every theme that supports Hugo. Then just follow the theme's installation guide, and you'll have the theme set up easily, step by step.

Here I particularly recommend [Even](https://themes.gohugo.io/hugo-theme-even/) and [Jane](https://themes.gohugo.io/hugo-theme-jane/). Personally, I also prefer the Jane theme's style—it feels very clean and pretty.

Most themes can be installed with Git like this:

```bash
$ git clone https://github.com/olOwOlo/hugo-theme-even.git themes/even
```

Then copy a `config.toml` into the root of your site folder and modify the config to suit your needs, and the installation is basically complete. The Jane theme's [installation guide](https://github.com/xianmin/hugo-theme-jane/blob/master/README-zh.md) is fairly comprehensive; if you're not familiar with this, take a look and then apply what you learn to other themes.

In addition, according to Hugo's official documentation, the following commands are recommended for installing a theme:

```bash
$ git submodule add https://github.com/olOwOlo/hugo-theme-even.git themes/even
```

Or:

```bash
$ git clone --depth 1 --recursive https://github.com/olOwOlo/hugo-theme-even.git themes
```

I think using `git submodule add` is better, because once it's uploaded to GitHub, it can link directly to the corresponding repository.

### Starting to write posts

As briefly mentioned earlier, you can create a new blog post with the `hugo new` command. For example:

```bash
$ hugo new posts/first-post.md
```

This creates a new post under the `content` folder, saved in the file `first-post.md`.

A generated post comes with a **Front Matter** block. The theme's documentation will introduce some of it, but for the most part you still need to carefully read the official [Front Matter Formats](https://gohugo.io/content-management/front-matter/) introduction.

If you're unfamiliar with YAML or TOML, I suggest you first learn from these tutorials:

- [YAML syntax tutorial](http://ansible-tran.readthedocs.io/en/latest/docs/YAMLSyntax.html) 
- [TOML official documentation](https://github.com/toml-lang/toml) 

Although I personally like TOML's format, YAML is still used by more people; I don't know whether that will change in the future.

Finally, once you've finished writing a post, how do you preview it? Or, after changing the site's theme, how do you test it? With Hugo, that's really not hard at all:

```bash
$ hugo server -D
```

Then you can view the result in your browser at `http://localhost:1313/` or `http://127.0.0.1:1313/`. For details on using `hugo server`, see the official page: [hugo server](https://gohugo.io/commands/hugo_server/).

All Hugo commands can be found in [Commands | Hugo](https://gohugo.io/commands/). In Bash, you can use the `--help` option to look up how any command is used. The general command pattern is:

```bash
$ hugo [command] --help
```

To find all the Commands in Bash, just use `hugo --help`.

### Uploading the site (a minimalist Git tutorial)

Once you've tested the site and everything is fine, you can upload it to GitHub. If you're already a longtime Git user, you don't need to read this. If you're still a beginner, you can follow along and try my quick Git introduction—though it's an introduction without theory. This is also the simplest introductory tutorial for using GitHub. When I get a chance, I'll put together a detailed Git tutorial.

Uploading the site's content to GitHub takes six steps in total:

**Step 1**: Install Git

If you're not sure whether Git is installed on your computer, or whether the installation succeeded, you can confirm by checking the Git version:

```bash
$ git --version
git version 2.16.2.windows.1
```

A similar result to the one above means your Git is installed correctly. If not, you need to install it again. You can download and install it from the [Git official website](https://git-scm.com/); if you're not sure how to install it, take a look at the [Git installation guide](https://git-scm.com/book/en/v2/Getting-Started-Installing-Git).

After installing Git, to ensure that Git and GitHub can connect without a password—that is, to save yourself the effort of entering passwords in later work—you can establish a connection using SSH. If you feel that entering your username and password each time is no bother, you can skip this step:

```bash
$ ssh-keygen -t rsa -C "email address"
Generating public/private rsa key pair.
......
```

This `ssh-keygen` command will generally ask you to confirm the location and enter a passphrase; you can handle all of these operations by pressing Enter.

Then put the public RSA key you created on GitHub. First, extract the key with the command:

```bash
$ cat ~/.ssh/id_rsa.pub
```

Copy all the extracted information and paste it into the [GitHub SSH Keys management page](https://github.com/settings/keys). Give it a memorable name and save it, and the SSH connection is done.

**Step 2**: Create a repository

In the target folder, the Git repository creation command lets you create a repository on your machine. But that's not all—you also need to create a repository on GitHub. More specifically, if you need to create a Git repository for the folder `Zoll` locally, you need to run this in the root directory of that folder:

```bash
$ git init
```

On GitHub, select the "New Repository" link, give it a name, and click the "Create repository" button to finish the repository creation. For now you can ignore the follow-up actions GitHub asks for, such as creating a README file, because these will happen naturally once you push the files.

**Step 3**: Add the files

In the "Zoll" folder where you ran `Git init` earlier, run the following command:

```bash
$ git add .
```

This adds all the files to our newly created local repository. The operation is simple, and that completes adding the files.

**Step 4**: Commit the update

Adding the files isn't the end of it: you also need to create a description for the files you just added—that is, commit the update, because every time we change files, it's an update to them, and this step confirms that update.

```bash
$ git commit -m "text"
```

Here "text" is the message for this update; you can fill it in as needed.

**Step 5**: Connect the remote repository to the local one

We now have repositories both locally and on GitHub (the remote). Now let's associate them:

```bash
$ git remote add origin https://github.com/[user]/[zoll].git
```

Now the local files can be pushed to GitHub. Replace the URL in the command with the URL of the repository you just created on GitHub, press Enter, and the local and remote repositories are linked.

**Step 6**: Push the files

The final push is also fairly simple:

```bash
$ git push -u origin master
```

Once the push is complete, you can see the files we uploaded on GitHub.

After completing the steps above for the first time, future site updates only need the steps involved in Steps 3, 4, and 6.

### Publishing the site with Netlify

Publishing a site on Netlify isn't complicated either. Why not use the [Pages](https://pages.github.com/) feature that GitHub itself provides? For one thing, it can't perfectly solve the HTTPS connection problem; for another, GitHub's own connection speed isn't fast enough; and the biggest problem is that repository names are heavily restricted, which is really troublesome.

Connecting your GitHub site repository to Netlify and using Netlify to load the site is much simpler and easier, which is one of the main reasons I chose it.

Publishing a Hugo site on Netlify generally takes four steps:

**Step 1**: Add the Netlify configuration file

You need to create a file named `netlify.toml` in the root directory of the site. According to the official instructions, the file needs to contain the following:

```toml
[build]
publish = "public"
command = "hugo --gc --minify"

[context.production.environment]
HUGO_VERSION = "0.84.3"
HUGO_ENV = "production"
HUGO_ENABLEGITINFO = "true"

[context.split1]
command = "hugo --gc --minify --enableGitInfo"

[context.split1.environment]
HUGO_VERSION = "0.84.3"
HUGO_ENV = "production"

[context.deploy-preview]
command = "hugo --gc --minify --buildFuture -b $DEPLOY_PRIME_URL"

[context.deploy-preview.environment]
HUGO_VERSION = "0.84.3"

[context.branch-deploy]
command = "hugo --gc --minify -b $DEPLOY_PRIME_URL"

[context.branch-deploy.environment]
HUGO_VERSION = "0.84.3"

[context.next.environment]
HUGO_ENABLEGITINFO = "true"
```

After saving the file, you can upload it to GitHub, and the initial configuration is complete.

**Step 2**: Connect GitHub and Netlify

After registering with Netlify, you can connect the GitHub repository storing the site to Netlify. This step is surprisingly simple. If the site has been tested locally, the initial publication can be completed smoothly on Netlify. Once published, you'll be given a random URL; open it directly and you can see your site.

**Step 3**: Use your own domain

In most cases, using your own domain makes it easier to promote your blog and easier to show to classmates. Click the `Add Custom Domain` button, enter your domain, and then add an A record for Netlify's random address in your DNS manager. That's all.

**Step 4**: Enable `https` links

After setting up your custom domain, you can enable HTTPS using the settings in the SSL/TLS certificate section, or you can upload your own SSL certificate. These are almost all foolproof operations. Finally, don't forget to turn on the Force HTTPS option to ensure the site stays in an HTTPS environment.

At this point, you already have your own static blog website. It seems complicated, but trying it step by step is actually quite simple. For more detailed instructions on using Hugo with Netlify, see Hugo's official guide: [Host on Netlify](https://gohugo.io/hosting-and-deployment/hosting-on-netlify/).

### Afterword

Every time I change websites, I agonize over it. Having a good-looking, beautiful personal website is both easy and not easy. I hope this is a blog I won't need to spend more effort on for a long time to come, and I also hope I can write more, do more, and become a bit more interesting.

### Update, 2021-07-01

I recently gave this blog a complete overhaul. On the one hand, I fixed some issues; on the other hand, I also revised my résumé, modifying the [SimpleIntro](https://github.com/gangjun06/SimpleIntro) template to create a résumé template that can hold more content: [ExtendIntro](https://github.com/SidneyLYZhang/ExtendIntro). I hope everyone will come and show some support~ hahahaha~
