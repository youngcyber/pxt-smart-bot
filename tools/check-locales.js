// Every block, dropdown value, group and tooltip needs a Thai text,
// and every Thai block must use exactly the parameters of the English one.
const fs = require("fs"), path = require("path")
const { openUserProject, root } = require("./pxt-project")
const load = f => JSON.parse(fs.readFileSync(path.join(root, "_locales", "th", f), "utf8"))
const params = s => (s.replace(/\\\\?%/g, "").match(/%\w+/g) || []).sort().join()

;(async () => {
    const prj = await openUserProject("")
    await prj.buildAsync({ native: false })
    const api = (await prj.service.getAPIInfoAsync(prj.mainPkg)).byQName
    const strings = load("smart-bot-strings.json"), docs = load("smart-bot-jsdoc-strings.json")
    const bad = [], used = new Set(["{id:category}SmartBot", "smartBot|block"])
    const ids = new Set()
    let blocks = 0
    for (const [name, sym] of Object.entries(api)) {
        if (!name.startsWith("smartBot.")) continue
        const a = sym.attributes
        if (!a.block) continue
        const key = `${name}|block`
        used.add(key)
        if (!strings[key]) bad.push(`no Thai block: ${key}`)
        if (!a.blockId) continue                         // dropdown value
        blocks++
        if (ids.has(a.blockId)) bad.push(`duplicate blockId ${a.blockId}`)
        ids.add(a.blockId)
        if (strings[key] && params(strings[key]) != params(a.block)) bad.push(`parameters differ: ${key}`)
        if (a._def.parameters.length != (sym.parameters || []).length) bad.push(`block does not show every parameter: ${name}`)
        // The editor silently ignores an enum default without its full name.
        for (const [param, value] of Object.entries(a.paramDefl || {})) {
            if (/^[A-Za-z]\w*\./.test(value) && !api[value]) bad.push(`unknown default ${value} for ${param}: ${name}`)
        }
        if (!docs[name]) bad.push(`no Thai tooltip: ${name}`)
        used.add(`{id:group}${a.group}`)
        if (!strings[`{id:group}${a.group}`]) bad.push(`no Thai group: ${a.group}`)
    }
    for (const k of Object.keys(strings)) if (!used.has(k)) bad.push(`unused: ${k}`)
    for (const k of Object.keys(docs)) if (!api[k]) bad.push(`unused tooltip: ${k}`)
    console.log(bad.length ? bad.join("\n") : `${blocks} blocks, ${Object.keys(strings).length} Thai strings: OK`)
    process.exit(bad.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
