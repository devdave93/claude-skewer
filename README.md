<div align="center">

<img src=".claude-plugin/icon.png" width="160" alt="A skewer with three speech bubbles on it, the middle one smiling">

# Skewer

**Claude grills you. Skewer its questions and answer them one by one.**

A [Claude Code](https://code.claude.com) mod for quote replies: select what Claude said, click Reply, answer right under it.

[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-D77757?style=flat-square)](https://code.claude.com)
[![Release](https://img.shields.io/github/v/release/devdave93/claude-skewer?style=flat-square&color=333)](https://github.com/devdave93/claude-skewer/releases)
[![Runs locally](https://img.shields.io/badge/runs-100%25%20locally-2B5F94?style=flat-square)](#faq)
[![License: MIT](https://img.shields.io/badge/license-MIT-333?style=flat-square)](LICENSE)

[Install](#install) · [How it works](#how-it-works) · [Requirements](#requirements) · [FAQ](#faq)

<img src="assets/demo.gif" width="100%" alt="In a /grilling session: selecting a question in Claude's answer, clicking Reply and typing an answer under the quote, twice; then sending both">

</div>

## Install

```sh
claude plugin install skewer --marketplace devdave93/claude-skewer
```

Restart Claude Code, select some text in an answer, and **↩ Reply** appears above the prompt.

## Why

Claude asks three questions and makes two suggestions in one message. You have something to say about each.

<table>
<tr>
<th width="50%">Without Skewer</th>
<th width="50%">With Skewer</th>
</tr>
<tr>
<td valign="top">

```
for the first one only active, and
about the email thing, no, rather
a progress bar
```

Claude has to work out which answer belongs to what.

</td>
<td valign="top">

```
> Should the export include archived
> orders, or only active ones?
only active

> I'd email a link when it's ready.
no email, show a progress bar
```

Every answer sits under the words it is about.

</td>
</tr>
</table>

## Built for grilling sessions

I made Skewer because I use Matt Pocock's [`grilling`](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md) skill all the time. It interviews you about a plan in rounds: several numbered questions in one message, each with a recommended answer. The demo above shows one.

"Q1 yes" is enough when you agree. Skewer is for the rest, when you want to change one detail or push back on a single sentence:

```
Q1 yes

> Keep the exported files for 30 days.
7 is enough

> Only admins can export.
why not everyone who can see the orders?
```

It is an independent project and works with any answer from Claude, with or without the skill.

## How it works

1. **Select** any text in the chat with the mouse: a question, a statement, a line of a diff.
2. **Click ↩ Reply**, on the line above the prompt, at the right. The text lands in your prompt as a quote, word for word, with the cursor on the line below.
3. **Type your answer.** Repeat for the next point, then send everything at once.

Don't need the button? Esc, `×` or simply typing hides it, and it goes away by itself after 5 seconds.

## Requirements

- **Claude Code with mods.** Tested with v2.1.347. Mods are an early-access part of Claude Code and may change between releases.
- **Fullscreen mode** (`/tui fullscreen`) with the mouse on. If either is off, the mod tells you at startup what to turn on.

## FAQ

<details>
<summary><b>Does it send my conversation anywhere?</b></summary>

No. The mod makes no network requests and writes no files. It reads the text you select and your prompt, to put the quote in the right place. To see every Claude Code function it calls, clone the repository and run `claude plugin validate .` in it.
</details>

<details>
<summary><b>The button does not appear. What now?</b></summary>

Type `/tui fullscreen`, then select text in the chat, not in your own prompt. If you selected the very same text a moment ago and hid the button, select a little more or less of it.
</details>

<details>
<summary><b>Why does the button stay when I click elsewhere in the chat?</b></summary>

Claude Code does not tell a mod about such a click. Press Esc, or wait 5 seconds.
</details>

<details>
<summary><b>How do I update or remove it?</b></summary>

```sh
claude plugin update skewer@devdave93
claude plugin uninstall skewer@devdave93
```
</details>

## Development

```sh
claude plugin test .
claude plugin validate .
```

`hooks/register.tsx` wires the mod to Claude Code, `hooks/chip.tsx` draws the button, `hooks/needs.ts` checks the requirements, `hooks/text.ts` holds the text logic and `hooks/texts.ts` the button and message texts.

Found a bug or have an idea? [Open an issue](https://github.com/devdave93/claude-skewer/issues).

## License

[MIT](LICENSE)
