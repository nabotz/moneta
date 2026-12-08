# Moneta v2 in Penpot

The approved Moneta v2 design is described in [DESIGN.md](../DESIGN.md). In the Penpot project `Moneta`, open `Moneta — D1 Design System & Key Screens` and select the page beginning with `v2 Design` for the six editable boards. The `Moneta v2 colors` file contains the verified Light and Dark palettes.

The [editable Penpot archive](<Moneta — D1 Design System & Key Screens.penpot>) is included here for import into Penpot.

## Move the editable mockups

1. Export the v2 page and its component references with the Penpot Exporter plugin in Figma. Import the resulting file into the Moneta project in Penpot.
2. Verify that the six boards, main photo, text layers, component instances, and tab glyphs render after import. Remove the wrapper fills from any tab glyphs that still render as squares. [Penpot migration guide](https://help.penpot.app/user-guide/first-steps/migration-guide/)
3. Open the imported file and choose **MCP → Connect** to make it available to Codex. [Penpot MCP setup](https://help.penpot.app/mcp/)

## Light and dark palettes

[`moneta-v2-colors.json`](moneta-v2-colors.json) contains the two appearance modes used by the Android theme. In Penpot, import it with **Tokens → Tools → Import → Single JSON file**. Token import replaces the target file's token definitions. Import into a separate library if the migrated file already has variables, then apply the matching semantic tokens to the boards. Select **Appearance → Light** or **Appearance → Dark** to preview each palette. [Penpot token format](https://penpot.app/blog/a-practical-guide-to-the-design-tokens-json-format/)
