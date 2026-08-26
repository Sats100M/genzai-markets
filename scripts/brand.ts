/**
 * Generates the X profile and header images.
 *
 *   npm run brand
 *
 * Writes real PNGs to brand/, sized to what X actually wants:
 *   x-avatar.png   400x400,  cropped to a circle by X
 *   x-cover.png   1500x500,  heavily cropped on mobile
 *
 * The seal is rendered by lib/hanko.ts and embedded as an SVG data URI, so the
 * brand assets and the token art come from one renderer rather than drifting
 * apart the first time either is touched.
 *
 * Two constraints shape the layouts. X crops the avatar to a circle, so nothing
 * may sit in the corners. And X overlays the avatar plus profile text across the
 * lower left of the header, so that region is left deliberately empty.
 *
 * Written with createElement rather than JSX because the repo runs TypeScript
 * through Node's strip-only mode, which removes types but cannot compile JSX.
 */

import { createElement as h, type ReactElement } from 'react'
import { mkdir, writeFile } from 'node:fs/promises'
import { ImageResponse } from 'next/og.js'
import { hankoSvg } from '../lib/hanko.ts'
import { cardFonts, C } from '../lib/card-font.ts'

const OUT = 'brand'
/** Next serves app/icon.png as the favicon automatically. */
const APP = 'app'

/** The house seal. A fixed address, so the brand mark never changes. */
const HOUSE = '0x67656e7a61690000000000000000000000000000'

const dataUri = (svg: string) =>
  `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`

async function png(el: ReactElement, width: number, height: number, extra: string) {
  const res = new ImageResponse(el, { width, height, fonts: await cardFonts(extra) })
  return Buffer.from(await res.arrayBuffer())
}

async function main() {
  await mkdir(OUT, { recursive: true })

  // The house mark, not a record, so it ships fully carved. Cut round, because
  // X masks the avatar to a circle and a round stone sits inside that mask
  // instead of losing its corners to it.
  //
  // The glyph is drawn as a separate layer instead of inside the SVG. SVG <text>
  // resolves against a font, and a rasterizer outside a browser has none, so the
  // character silently disappears. Satori has the fonts loaded, so it draws it.
  //
  // Mottling is dialled back for the same reason: at full strength it reads as
  // static once X scales this to 48px.
  //
  // Streak is zero on purpose. The ring is a record indicator and the house mark
  // has no record, so drawing one would be claiming something.
  const seal = hankoSvg({
    address: HOUSE,
    record: { calls: 120, streak: 0, skill: 0.2 },
    size: 2048, shape: 'round', glyph: false, mottle: 0.42,
  })
  const sealSrc = dataUri(seal)

  /** Stone plus its character, composed. `px` is the rendered stone width. */
  const mark = (px: number) =>
    h(
      'div',
      {
        style: {
          width: px, height: px, display: 'flex', position: 'relative',
          alignItems: 'center', justifyContent: 'center',
        },
      },
      h('img', { src: sealSrc, width: px, height: px, style: { position: 'absolute' } }),
      h(
        'div',
        {
          style: {
            display: 'flex', position: 'relative',
            fontSize: Math.round(px * 0.42), fontFamily: 'Mincho',
            fontWeight: 700, color: C.sumi, lineHeight: 1,
          },
        },
        '現',
      ),
    )

  /* ─────────── avatar ─────────── */
  // Nothing in the corners: X renders this as a circle.
  const avatar = h(
    'div',
    {
      style: {
        width: 400, height: 400, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: C.sumi,
      },
    },
    mark(330),
  )

  /* ─────────── header ─────────── */
  // The lower left is left empty for the avatar and profile text X overlays.
  // X trims the top and bottom of a header and overlays the avatar and profile
  // text across the lower left, and mobile crops harder still. So everything
  // sits in a centred band and the lower left is left empty.
  //
  // Text only. No wordmark and no seal: the avatar directly below already
  // carries the mark, and the profile name already carries the name, so the
  // header spends its whole width on the one line nobody else is saying.
  const cover = h(
    'div',
    {
      style: {
        width: 1500, height: 500, display: 'flex', position: 'relative',
        background: C.sumi, overflow: 'hidden',
      },
    },
    // vermillion edge, which survives any horizontal crop
    h('div', {
      style: {
        position: 'absolute', right: 0, top: 0, width: 14, height: 500,
        background: C.shu, display: 'flex',
      },
    }),

    h(
      'div',
      {
        style: {
          position: 'absolute', left: 108, top: 150,
          display: 'flex', flexDirection: 'column',
        },
      },
      h(
        'div',
        {
          style: {
            fontSize: 124, fontFamily: 'Mincho', fontWeight: 700,
            color: C.kinari, letterSpacing: -3, display: 'flex', lineHeight: 1,
          },
        },
        'Prove you called it.',
      ),
      h(
        'div',
        {
          style: {
            fontSize: 34, fontFamily: 'Mono', color: C.shu,
            display: 'flex', marginTop: 32, letterSpacing: 0.5,
          },
        },
        'Locked before the move. Opened at midnight. Scored.',
      ),
    ),
  )

  /* ─────────── favicon ─────────── */
  // Deliberately not the full seal. At 16px the frayed edge, the rim ticks and
  // the mottling all collapse into noise, so the favicon is the same idea drawn
  // flat: solid vermillion field, character in negative, nothing else.
  const icon = (px: number) =>
    h(
      'div',
      {
        style: {
          width: px, height: px, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          background: C.shu,
          // Round, matching the stone. A square favicon sits inside the browser
          // tab's own square and reads as a coloured block; a disc reads as a
          // seal at 16px, which is the only size that matters here.
          borderRadius: px,
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex', fontSize: Math.round(px * 0.56),
            fontFamily: 'Mincho', fontWeight: 700, color: C.sumi, lineHeight: 1,
          },
        },
        '現',
      ),
    )

  /* ─────────── HD profile pictures ─────────── */
  // For video and anywhere the 400px avatar would be upscaled. Two variants:
  // one on ink for use as a plain profile picture, one with a transparent
  // surround so it can be laid over footage.
  //
  // The transparent version gets a solid vermillion disc behind the stone.
  // Without it the mottling punches holes clean through to whatever is behind,
  // and a seal you can see the video through reads as a mistake.
  const pfp = (px: number, transparent: boolean) =>
    h(
      'div',
      {
        style: {
          width: px, height: px, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          position: 'relative',
          ...(transparent ? {} : { background: C.sumi }),
        },
      },
      transparent
        ? h('div', {
            style: {
              position: 'absolute', width: Math.round(px * 0.63), height: Math.round(px * 0.63),
              borderRadius: px, background: C.shu, display: 'flex',
            },
          })
        : null,
      h(
        'div',
        { style: { display: 'flex', position: 'relative' } },
        mark(Math.round(px * 0.8)),
      ),
    )

  const jobs: Array<[string, ReactElement, number, number, string]> = [
    [`${OUT}/pfp-2048.png`, pfp(2048, false), 2048, 2048, '封現在'],
    [`${OUT}/pfp-2048-transparent.png`, pfp(2048, true), 2048, 2048, '封現在'],
    [`${OUT}/x-avatar.png`, avatar, 400, 400, '封現在'],
    [`${OUT}/x-cover.png`, cover, 1500, 500, '封現在'],
    [`${APP}/icon.png`, icon(512), 512, 512, '現'],
    [`${APP}/apple-icon.png`, icon(180), 180, 180, '現'],
  ]

  for (const [name, el, w, h_, extra] of jobs) {
    const buf = await png(el, w, h_, extra)
    await writeFile(name, buf)
    // PNG dimensions live at bytes 16..24, so this reports what was actually
    // written rather than what was asked for.
    console.log(
      `${name.padEnd(22)} ${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}  ` +
      `${(buf.length / 1024).toFixed(1)} KB`,
    )
  }

  console.log(`\nwritten to ${OUT}/`)
}

await main()
