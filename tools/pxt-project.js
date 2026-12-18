// Opens MakeCode projects with the same compiler the web editor uses.
const path = require("path")
const mkc = require("makecode-core/built/mkc")
const { setHost } = require("makecode-core/built/host")
const { createNodeHost } = require("makecode/built/nodeHost")
const root = path.join(__dirname, "..")
setHost(createNodeHost())
mkc.setLogging({ log: () => {}, error: console.error, debug: () => {} })

/**
 * A user's project that imports this extension as a GitHub dependency, the way
 * students do. The dependency is served from this folder; nothing is written.
 */
async function openUserProject(mainTs) {
    const files = {
        "mkc.json": JSON.stringify({ links: { "smart-bot": root } }),
        "pxt.json": JSON.stringify({
            name: "example", version: "0.0.1", description: "", license: "MIT",
            dependencies: { core: "*", "smart-bot": "github:local/pxt-smart-bot#v0.0.0" },
            files: ["main.ts"], supportedTargets: ["microbit"],
        }),
        "main.ts": mainTs,
    }
    const prj = new mkc.Project(root)
    prj.writePxtModules = false
    prj.readFileAsync = async f => {
        if (f in files) return files[f]
        throw new Error("no file " + f)
    }
    prj.saveBuiltFilesAsync = async () => {}
    return prj
}
module.exports = { openUserProject, root }
