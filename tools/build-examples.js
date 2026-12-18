// Compiles every example as a student's project, then converts it to blocks.
// A grey "typescript" block means the example cannot be shown as blocks.
const fs = require("fs"), path = require("path")
const { openUserProject, root } = require("./pxt-project")
const dir = path.join(root, "examples")

;(async () => {
    let failed = 0
    const list = [["test.ts", path.join(root, "test.ts")],
        ...fs.readdirSync(dir).filter(f => f.endsWith(".ts")).sort().map(f => [f, path.join(dir, f)])]
    for (const [name, file] of list) {
        const prj = await openUserProject(fs.readFileSync(file, "utf8"))
        let problem = ""
        let count = 0
        try {
            const res = await prj.buildAsync({ native: true })
            if (!res.success || !res.outfiles["mbcodal-binary.hex"]) problem = "no V2 hex: " + JSON.stringify(res.diagnostics.slice(0, 3))
            const options = await prj.service.getOptionsAsync(prj.mainPkg, {})
            const d = await prj.service.languageService.performOperationAsync("decompile", { options, fileName: "main.ts" })
            const xml = d.outfiles["main.blocks"] || ""
            count = (xml.match(/type="smartbot_/g) || []).length
            const grey = (xml.match(/type="typescript_\w+"/g) || []).length
            if (!problem && (!d.success || !count)) problem = "cannot be converted to blocks"
            if (!problem && grey) problem = `${grey} grey block(s)`
        } catch (e) { problem = e.message }
        if (problem) failed++
        console.log(`${problem ? "FAIL" : "ok  "} ${name} ${problem || count + " Smart Bot blocks"}`)
    }
    process.exit(failed ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
