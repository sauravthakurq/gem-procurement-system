# Contributing to GeM AI Procurement System

First off, thank you for considering contributing to GeM AI Procurement System! It's people like you that make open-source such a fantastic community.

## 1. Where do I go from here?

If you've noticed a bug or have a feature request, make one! It's generally best if you get confirmation of your bug or approval for your feature request this way before starting to code.

## 2. Fork & create a branch

If this is something you think you can fix, then fork GeM AI Procurement System and create a branch with a descriptive name.

A good branch name would be (where issue #325 is the ticket you're working on):

```sh
git checkout -b 325-add-graphql-support
```

## 3. Get the test suite running

Make sure you're using Docker to run the application to ensure environment parity:

```sh
docker-compose up -d
```

Ensure all your backend tests pass (if applicable):
```sh
docker exec -it gem_backend pytest
```

## 4. Implement your fix or feature

At this point, you're ready to make your changes! Feel free to ask for help; everyone is a beginner at first.

## 5. Make a Pull Request

At this point, you should switch back to your master branch and make sure it's up to date with GeM AI Procurement System's master branch:

```sh
git remote add upstream git@github.com:SauravThakur/gem-procurement-system.git
git checkout master
git pull upstream master
```

Then update your feature branch from your local copy of master, and push it!

```sh
git checkout 325-add-graphql-support
git rebase master
git push --set-upstream origin 325-add-graphql-support
```

Finally, go to GitHub and make a Pull Request.

## 6. Keeping your Pull Request updated

If a maintainer asks you to "rebase" your PR, they're saying that a lot of code has changed, and that you need to update your branch so it's easier to merge.

## Coding Style

* **Frontend**: We use Prettier and ESLint. Run `npm run lint` before committing.
* **Backend**: We use `black` and `flake8` for formatting Python code.

## Code of Conduct

Please note that this project is released with a Contributor Code of Conduct. By participating in this project you agree to abide by its terms.
