import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { getSpellById } from '../data'
import type { CharacterBuildState } from '../types/character'
import type { Spell } from '../types/dnd'
import {
  ABILITY_LABELS,
  ABILITY_ORDER,
  WEAPON_MASTERY_DESCRIPTIONS,
  computeCharacterSummary,
  formatSignedNumber,
} from './characterCalculations'
import {
  computeSpellcastingSummary,
  formatSpellComponents,
} from './spellcastingHelpers'

const PAGE_WIDTH = 612 // US Letter width in pt
const PAGE_HEIGHT = 792 // US Letter height in pt
const MARGIN = 36

const COLOR_INK = rgb(0.08, 0.1, 0.15)
const COLOR_MUTED = rgb(0.38, 0.43, 0.5)
const COLOR_BORDER = rgb(0.76, 0.8, 0.85)
const COLOR_DARK_BORDER = rgb(0.15, 0.19, 0.27)
const COLOR_FILL_LIGHT = rgb(0.96, 0.97, 0.98)
const COLOR_FILL_ACCENT = rgb(0.99, 0.96, 0.89)
const COLOR_ACCENT_TEXT = rgb(0.62, 0.36, 0.04)
const COLOR_WHITE = rgb(1, 1, 1)

/**
 * Normalizes characters outside WinAnsi so StandardFonts never throw.
 */
function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const clean = sanitizePdfText(text).replace(/\s+/g, ' ').trim()
  if (!clean) return []

  const words = clean.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function drawSectionHeader(
  page: PDFPage,
  title: string,
  x: number,
  y: number,
  width: number,
  boldFont: PDFFont,
): number {
  page.drawText(sanitizePdfText(title.toUpperCase()), {
    x,
    y,
    size: 8.5,
    font: boldFont,
    color: COLOR_DARK_BORDER,
  })
  page.drawLine({
    start: { x, y: y - 3 },
    end: { x: x + width, y: y - 3 },
    thickness: 0.75,
    color: COLOR_BORDER,
  })
  return y - 13
}

/**
 * Generates a clean, printable US Letter PDF of the D&D 2024 character sheet.
 */
export async function generateCharacterSheetPdf(
  state: CharacterBuildState,
): Promise<Uint8Array> {
  const summary = computeCharacterSummary(state)
  const spellcasting = computeSpellcastingSummary(state, summary)

  const preparedCantrips = state.preparedCantripIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell))

  const preparedLevel1Spells = state.preparedSpellIds
    .map((id) => getSpellById(id))
    .filter((spell): spell is Spell => Boolean(spell))

  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const charName = sanitizePdfText(state.name.trim() || 'Unnamed Adventurer')
  const activeLineage = summary.species?.lineages?.find(
    (l) => l.id === state.lineageId,
  )
  const speciesLabel = summary.species
    ? activeLineage
      ? `${state.speciesSize ?? summary.species.sizeOptions[0]} ${summary.species.name} (${activeLineage.name})`
      : `${state.speciesSize ?? summary.species.sizeOptions[0]} ${summary.species.name}`
    : 'No Species'
  const classLabel = summary.characterClass
    ? `${summary.characterClass.name} ${state.level}`
    : `Level ${state.level} Adventurer`
  const backgroundLabel = summary.background?.name ?? 'No Background'

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])

  // --- Header Banner ---
  const headerBottom = PAGE_HEIGHT - MARGIN - 54
  page.drawRectangle({
    x: MARGIN,
    y: headerBottom,
    width: PAGE_WIDTH - MARGIN * 2,
    height: 54,
    color: COLOR_FILL_LIGHT,
    borderColor: COLOR_DARK_BORDER,
    borderWidth: 1.2,
  })

  page.drawText('D&D 2024 CHARACTER SHEET', {
    x: MARGIN + 10,
    y: headerBottom + 41,
    size: 7,
    font: boldFont,
    color: COLOR_MUTED,
  })

  page.drawText(charName, {
    x: MARGIN + 10,
    y: headerBottom + 23,
    size: 16,
    font: boldFont,
    color: COLOR_INK,
  })

  page.drawText(
    sanitizePdfText(`${classLabel}  |  ${speciesLabel}  |  ${backgroundLabel}`),
    {
      x: MARGIN + 10,
      y: headerBottom + 9,
      size: 8.5,
      font,
      color: COLOR_MUTED,
    },
  )

  // Proficiency, Hit Dice, Heroic Inspiration boxes on right side of header
  const profBoxX = PAGE_WIDTH - MARGIN - 208
  page.drawRectangle({
    x: profBoxX,
    y: headerBottom + 7,
    width: 52,
    height: 40,
    color: COLOR_WHITE,
    borderColor: COLOR_BORDER,
    borderWidth: 0.75,
  })
  page.drawText('PROF', {
    x: profBoxX + 14,
    y: headerBottom + 36,
    size: 6.5,
    font: boldFont,
    color: COLOR_MUTED,
  })
  page.drawText(formatSignedNumber(summary.proficiencyBonus), {
    x: profBoxX + 18,
    y: headerBottom + 16,
    size: 13,
    font: boldFont,
    color: COLOR_INK,
  })

  const hdBoxX = profBoxX + 58
  const hitDiceText = summary.characterClass
    ? `${state.level}d${summary.characterClass.hitDie}`
    : '-'
  page.drawRectangle({
    x: hdBoxX,
    y: headerBottom + 7,
    width: 52,
    height: 40,
    color: COLOR_WHITE,
    borderColor: COLOR_BORDER,
    borderWidth: 0.75,
  })
  page.drawText('HIT DICE', {
    x: hdBoxX + 8,
    y: headerBottom + 36,
    size: 6.5,
    font: boldFont,
    color: COLOR_MUTED,
  })
  page.drawText(hitDiceText, {
    x: hdBoxX + 13,
    y: headerBottom + 16,
    size: 12,
    font: boldFont,
    color: COLOR_INK,
  })

  const inspBoxX = hdBoxX + 58
  page.drawRectangle({
    x: inspBoxX,
    y: headerBottom + 7,
    width: 84,
    height: 40,
    color: COLOR_FILL_ACCENT,
    borderColor: COLOR_DARK_BORDER,
    borderWidth: 1,
  })
  page.drawRectangle({
    x: inspBoxX + 8,
    y: headerBottom + 20,
    width: 11,
    height: 11,
    color: COLOR_WHITE,
    borderColor: COLOR_DARK_BORDER,
    borderWidth: 1,
  })
  if (state.heroicInspiration) {
    page.drawLine({
      start: { x: inspBoxX + 10, y: headerBottom + 22 },
      end: { x: inspBoxX + 17, y: headerBottom + 29 },
      thickness: 1.5,
      color: COLOR_ACCENT_TEXT,
    })
    page.drawLine({
      start: { x: inspBoxX + 10, y: headerBottom + 29 },
      end: { x: inspBoxX + 17, y: headerBottom + 22 },
      thickness: 1.5,
      color: COLOR_ACCENT_TEXT,
    })
  }
  page.drawText('HEROIC', {
    x: inspBoxX + 24,
    y: headerBottom + 28,
    size: 7,
    font: boldFont,
    color: COLOR_INK,
  })
  page.drawText('INSPIRATION', {
    x: inspBoxX + 24,
    y: headerBottom + 18,
    size: 6.5,
    font: boldFont,
    color: COLOR_ACCENT_TEXT,
  })

  // --- Two-Column Body ---
  const leftX = MARGIN
  const leftW = 180
  const rightX = MARGIN + leftW + 14
  const rightW = PAGE_WIDTH - MARGIN - rightX
  let leftY = headerBottom - 16
  let rightY = headerBottom - 16

  // Left Column: Ability Scores (2x3 grid)
  leftY = drawSectionHeader(page, 'Ability Scores', leftX, leftY, leftW, boldFont)
  const abBoxW = (leftW - 8) / 2
  const abBoxH = 44
  ABILITY_ORDER.forEach((ability, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const bx = leftX + col * (abBoxW + 8)
    const by = leftY - row * (abBoxH + 6) - abBoxH
    const detail = summary.abilities[ability]

    page.drawRectangle({
      x: bx,
      y: by,
      width: abBoxW,
      height: abBoxH,
      color: COLOR_FILL_LIGHT,
      borderColor: COLOR_BORDER,
      borderWidth: 0.75,
    })

    page.drawText(ABILITY_LABELS[ability].toUpperCase(), {
      x: bx + 6,
      y: by + 33,
      size: 6.5,
      font: boldFont,
      color: COLOR_MUTED,
    })

    page.drawText(formatSignedNumber(detail.modifier), {
      x: bx + 8,
      y: by + 11,
      size: 15,
      font: boldFont,
      color: COLOR_INK,
    })

    page.drawRectangle({
      x: bx + abBoxW - 28,
      y: by + 8,
      width: 22,
      height: 16,
      color: COLOR_WHITE,
      borderColor: COLOR_BORDER,
      borderWidth: 0.75,
    })
    page.drawText(`${detail.total}`, {
      x: bx + abBoxW - (detail.total >= 10 ? 23 : 20),
      y: by + 12,
      size: 9,
      font: boldFont,
      color: COLOR_INK,
    })
  })
  leftY -= 3 * (abBoxH + 6) + 10

  // Left Column: Saving Throws
  leftY = drawSectionHeader(page, 'Saving Throws', leftX, leftY, leftW, boldFont)
  for (const ability of ABILITY_ORDER) {
    const save = summary.savingThrows[ability]
    page.drawCircle({
      x: leftX + 5,
      y: leftY + 3,
      size: 3,
      color: save.proficient ? COLOR_DARK_BORDER : COLOR_WHITE,
      borderColor: COLOR_DARK_BORDER,
      borderWidth: 0.8,
    })
    page.drawText(ABILITY_LABELS[ability], {
      x: leftX + 14,
      y: leftY,
      size: 8.5,
      font: save.proficient ? boldFont : font,
      color: COLOR_INK,
    })
    const bonusStr = formatSignedNumber(save.bonus)
    page.drawText(bonusStr, {
      x: leftX + leftW - boldFont.widthOfTextAtSize(bonusStr, 8.5) - 2,
      y: leftY,
      size: 8.5,
      font: boldFont,
      color: COLOR_INK,
    })
    leftY -= 12.5
  }
  leftY -= 8

  // Left Column: Skills
  leftY = drawSectionHeader(page, 'Skills', leftX, leftY, leftW, boldFont)
  for (const skill of summary.skillDetails) {
    page.drawCircle({
      x: leftX + 5,
      y: leftY + 3,
      size: 2.8,
      color: skill.proficient ? COLOR_DARK_BORDER : COLOR_WHITE,
      borderColor: COLOR_DARK_BORDER,
      borderWidth: 0.8,
    })
    page.drawText(`${skill.name} (${skill.ability})`, {
      x: leftX + 13,
      y: leftY,
      size: 8,
      font: skill.proficient ? boldFont : font,
      color: COLOR_INK,
    })
    const bonusStr = formatSignedNumber(skill.bonus)
    page.drawText(bonusStr, {
      x: leftX + leftW - boldFont.widthOfTextAtSize(bonusStr, 8) - 2,
      y: leftY,
      size: 8,
      font: boldFont,
      color: COLOR_INK,
    })
    leftY -= 11.5
  }

  leftY -= 4
  page.drawRectangle({
    x: leftX,
    y: leftY - 12,
    width: leftW,
    height: 18,
    color: COLOR_FILL_LIGHT,
    borderColor: COLOR_BORDER,
    borderWidth: 0.75,
  })
  page.drawText('PASSIVE PERCEPTION', {
    x: leftX + 6,
    y: leftY - 6,
    size: 7.5,
    font: boldFont,
    color: COLOR_MUTED,
  })
  const ppStr = `${summary.passivePerception}`
  page.drawText(ppStr, {
    x: leftX + leftW - boldFont.widthOfTextAtSize(ppStr, 9) - 8,
    y: leftY - 6,
    size: 9,
    font: boldFont,
    color: COLOR_INK,
  })
  leftY -= 20

  // --- Right Column: Combat Vitals ---
  const vitalW = (rightW - 18) / 4
  const vitalH = 48
  const vitals = [
    {
      label: 'ARMOR CLASS',
      value: `${summary.ac.value}`,
      sub: summary.ac.equippedArmorName ?? summary.ac.activeMode,
      strong: true,
    },
    {
      label: 'INITIATIVE',
      value: formatSignedNumber(summary.initiative.value),
      sub: summary.initiative.formula,
      strong: false,
    },
    {
      label: 'SPEED',
      value: summary.speed !== null ? `${summary.speed} ft` : '-',
      sub: summary.darkvision ? `DV ${summary.darkvision} ft` : 'Normal Vision',
      strong: false,
    },
    {
      label: 'MAX HP',
      value: summary.hp.max !== null ? `${summary.hp.max}` : '-',
      sub: summary.characterClass ? `d${summary.characterClass.hitDie}` : 'No Class',
      strong: true,
    },
  ]

  vitals.forEach((vital, idx) => {
    const vx = rightX + idx * (vitalW + 6)
    const vy = rightY - vitalH
    page.drawRectangle({
      x: vx,
      y: vy,
      width: vitalW,
      height: vitalH,
      color: COLOR_FILL_LIGHT,
      borderColor: vital.strong ? COLOR_DARK_BORDER : COLOR_BORDER,
      borderWidth: vital.strong ? 1.2 : 0.75,
    })
    page.drawText(vital.label, {
      x: vx + 6,
      y: vy + 36,
      size: 6.5,
      font: boldFont,
      color: COLOR_MUTED,
    })
    page.drawText(sanitizePdfText(vital.value), {
      x: vx + 6,
      y: vy + 16,
      size: 14,
      font: boldFont,
      color: COLOR_INK,
    })
    const subLines = wrapText(vital.sub, font, 6.2, vitalW - 10)
    if (subLines[0]) {
      page.drawText(subLines[0], {
        x: vx + 6,
        y: vy + 5,
        size: 6.2,
        font,
        color: COLOR_MUTED,
      })
    }
  })
  rightY -= vitalH + 16

  // Right Column: Weapon Attacks & Mastery
  rightY = drawSectionHeader(
    page,
    'Weapon Attacks & Weapon Mastery',
    rightX,
    rightY,
    rightW,
    boldFont,
  )

  if (summary.equippedWeapons.length === 0) {
    page.drawText('No weapons equipped.', {
      x: rightX,
      y: rightY,
      size: 8,
      font,
      color: COLOR_MUTED,
    })
    rightY -= 16
  } else {
    for (const weapon of summary.equippedWeapons) {
      const atkText = formatSignedNumber(weapon.attackBonus)
      const headerLine = `${weapon.name}   |   Atk ${atkText}   |   ${weapon.damageText}   |   Mastery: ${weapon.mastery}`
      page.drawText(sanitizePdfText(headerLine), {
        x: rightX,
        y: rightY,
        size: 8.2,
        font: boldFont,
        color: COLOR_INK,
      })
      rightY -= 10
      const propsText = [
        ...weapon.properties,
        ...(weapon.range ? [`Range ${weapon.range}`] : []),
      ].join(', ')
      if (propsText) {
        page.drawText(sanitizePdfText(`Properties: ${propsText}`), {
          x: rightX + 8,
          y: rightY,
          size: 7.2,
          font,
          color: COLOR_MUTED,
        })
        rightY -= 10
      }
    }

    const masteries = Array.from(
      new Set(summary.equippedWeapons.map((w) => w.mastery)),
    )
    for (const mastery of masteries) {
      const descLines = wrapText(
        `${mastery}: ${WEAPON_MASTERY_DESCRIPTIONS[mastery]}`,
        font,
        7.2,
        rightW - 8,
      )
      for (const line of descLines) {
        page.drawText(line, {
          x: rightX + 4,
          y: rightY,
          size: 7.2,
          font,
          color: COLOR_MUTED,
        })
        rightY -= 9.5
      }
    }
    rightY -= 6
  }

  // Right Column: Prepared Spells
  if (
    spellcasting.hasSpellcasting ||
    preparedCantrips.length > 0 ||
    preparedLevel1Spells.length > 0
  ) {
    rightY = drawSectionHeader(
      page,
      'Prepared Spells',
      rightX,
      rightY,
      rightW,
      boldFont,
    )
    const spellStats = [
      `Ability: ${spellcasting.spellcastingAbility ?? '-'}`,
      `Save DC: ${spellcasting.spellSaveDC ?? '-'}`,
      `Atk: ${
        spellcasting.spellAttackBonus !== null
          ? formatSignedNumber(spellcasting.spellAttackBonus)
          : '-'
      }`,
      ...(spellcasting.level1SlotsTotal > 0
        ? [
            `Lv1 Slots: ${spellcasting.level1SlotsAvailable}/${spellcasting.level1SlotsTotal}`,
          ]
        : []),
    ].join('   |   ')

    page.drawText(sanitizePdfText(spellStats), {
      x: rightX,
      y: rightY,
      size: 7.8,
      font: boldFont,
      color: COLOR_ACCENT_TEXT,
    })
    rightY -= 12

    const allPrepared = [
      ...preparedCantrips.map((s) => ({ ...s, tier: 'Cantrip' })),
      ...preparedLevel1Spells.map((s) => ({ ...s, tier: 'Lv.1' })),
    ]
    if (allPrepared.length === 0) {
      page.drawText('No spells prepared.', {
        x: rightX,
        y: rightY,
        size: 8,
        font,
        color: COLOR_MUTED,
      })
      rightY -= 14
    } else {
      for (const spell of allPrepared) {
        const line = `[${spell.tier}] ${spell.name} (${spell.school}) - ${spell.castingTime}, ${spell.range}, ${formatSpellComponents(spell)}`
        const wrapped = wrapText(line, font, 7.6, rightW)
        for (const wLine of wrapped) {
          page.drawText(wLine, {
            x: rightX,
            y: rightY,
            size: 7.6,
            font,
            color: COLOR_INK,
          })
          rightY -= 10
        }
      }
      rightY -= 6
    }
  }

  // Right Column: Equipment & Gold
  rightY = drawSectionHeader(
    page,
    `Equipment & Proficiencies (${state.gold} gp)`,
    rightX,
    rightY,
    rightW,
    boldFont,
  )
  const profLines = wrapText(
    `Armor: ${summary.characterClass?.armorTraining.join(', ') || 'None'} | Weapons: ${summary.characterClass?.weaponProficiencies.join(', ') || 'None'} | Tools: ${summary.background?.toolProficiency ?? 'None'}`,
    font,
    7.4,
    rightW,
  )
  for (const line of profLines) {
    page.drawText(line, {
      x: rightX,
      y: rightY,
      size: 7.4,
      font,
      color: COLOR_MUTED,
    })
    rightY -= 9.5
  }
  rightY -= 3

  if (state.inventory.length === 0) {
    page.drawText('No items in inventory.', {
      x: rightX,
      y: rightY,
      size: 7.8,
      font,
      color: COLOR_MUTED,
    })
    rightY -= 12
  } else {
    for (const item of state.inventory) {
      const qty = item.quantity > 1 ? ` x${item.quantity}` : ''
      const eq = item.equipped ? ' [Equipped]' : ''
      page.drawText(sanitizePdfText(`- ${item.name}${qty}${eq}`), {
        x: rightX,
        y: rightY,
        size: 7.8,
        font: item.equipped ? boldFont : font,
        color: COLOR_INK,
      })
      rightY -= 10.5
      if (rightY < MARGIN + 20) break
    }
  }

  // --- Full-Width Features & Traits (flows onto Page 2+ if needed) ---
  let flowY = Math.min(leftY, rightY) - 14
  const fullW = PAGE_WIDTH - MARGIN * 2

  const ensureSpace = (needed: number) => {
    if (flowY - needed < MARGIN) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
      flowY = PAGE_HEIGHT - MARGIN
      page.drawText(sanitizePdfText(`${charName} - Features & Traits (cont.)`), {
        x: MARGIN,
        y: flowY,
        size: 8,
        font: boldFont,
        color: COLOR_MUTED,
      })
      flowY -= 18
    }
  }

  ensureSpace(32)
  flowY = drawSectionHeader(
    page,
    'Class, Species & Origin Feat Features',
    MARGIN,
    flowY,
    fullW,
    boldFont,
  )

  const featureEntries: Array<{ title: string; body: string }> = []

  if (summary.characterClass) {
    for (const f of summary.characterClass.features.filter(
      (feat) => feat.level <= state.level,
    )) {
      featureEntries.push({
        title: `${f.name} (Class Lv. ${f.level})`,
        body: f.description,
      })
    }
  }

  if (summary.species) {
    for (const t of summary.species.traits) {
      featureEntries.push({
        title: `${t.name} (${summary.species.name})`,
        body: t.description,
      })
    }
    if (activeLineage) {
      featureEntries.push({
        title: `${activeLineage.name} Lineage`,
        body: `${activeLineage.level1Benefit}${state.level >= 3 ? ` Lv.3 Spell: ${activeLineage.level3Spell}.` : ''}${state.level >= 5 ? ` Lv.5 Spell: ${activeLineage.level5Spell}.` : ''}`,
      })
    }
  }

  for (const feat of summary.feats) {
    featureEntries.push({
      title: `${feat.name} [${feat.sourceLabel}]`,
      body: feat.description,
    })
  }

  if (featureEntries.length === 0) {
    page.drawText('No class, species, or feat features selected yet.', {
      x: MARGIN,
      y: flowY,
      size: 8,
      font,
      color: COLOR_MUTED,
    })
  } else {
    for (const entry of featureEntries) {
      const bodyLines = wrapText(entry.body, font, 7.8, fullW - 8)
      ensureSpace(14 + bodyLines.length * 10)
      page.drawText(sanitizePdfText(entry.title), {
        x: MARGIN,
        y: flowY,
        size: 8.2,
        font: boldFont,
        color: COLOR_INK,
      })
      flowY -= 10.5
      for (const line of bodyLines) {
        page.drawText(line, {
          x: MARGIN + 8,
          y: flowY,
          size: 7.8,
          font,
          color: COLOR_MUTED,
        })
        flowY -= 10
      }
      flowY -= 4
    }
  }

  return pdfDoc.save()
}

/**
 * Generates and triggers a browser download of the character sheet PDF.
 */
export async function downloadCharacterSheetPdf(
  state: CharacterBuildState,
): Promise<void> {
  const bytes = await generateCharacterSheetPdf(state)
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/pdf',
  })
  const url = URL.createObjectURL(blob)

  const slug =
    (state.name.trim() || 'unnamed-adventurer')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'character'

  const link = document.createElement('a')
  link.href = url
  link.download = `${slug}-dnd2024-sheet.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
