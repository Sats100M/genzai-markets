/** Compile contracts with solc and write artifacts to build/. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import solc from 'solc'

const SRC = 'contracts'
const OUT = 'build'

const sources: Record<string, { content: string }> = {}
for (const f of readdirSync(SRC).filter((f) => f.endsWith('.sol'))) {
  sources[f] = { content: readFileSync(join(SRC, f), 'utf8') }
}

const input = {
  language: 'Solidity',
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.gasEstimates'] } },
  },
}

const out = JSON.parse(solc.compile(JSON.stringify(input)))

const errors = (out.errors ?? []).filter((e: any) => e.severity === 'error')
const warnings = (out.errors ?? []).filter((e: any) => e.severity === 'warning')

for (const w of warnings) console.log('warning:', w.formattedMessage.trim().split('\n')[0])
if (errors.length) {
  for (const e of errors) console.error('\n' + e.formattedMessage)
  process.exit(1)
}

mkdirSync(OUT, { recursive: true })
let n = 0
for (const [file, contracts] of Object.entries<any>(out.contracts ?? {})) {
  for (const [name, c] of Object.entries<any>(contracts)) {
    const bytecode = c.evm.bytecode.object
    if (!bytecode) continue
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ abi: c.abi, bytecode: '0x' + bytecode }, null, 2))
    const size = bytecode.length / 2
    console.log(`${name.padEnd(16)} ${String(size).padStart(6)} bytes  ${file}`)
    if (c.evm.gasEstimates?.external) {
      for (const [fn, gas] of Object.entries(c.evm.gasEstimates.external)) {
        if (gas !== 'infinite') console.log(`  ${fn.padEnd(46)} ~${gas} gas`)
      }
    }
    n++
  }
}
console.log(`\ncompiled ${n} contract(s) -> ${OUT}/`)
