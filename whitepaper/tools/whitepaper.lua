-- Pandoc Lua filter: whitepaper LaTeX from the Markdown sources in source/.
--  * @sec:, @fig:, @tbl: references become "Chapter/Section/Figure/Table~\ref{...}"
--  * figures become floats with the vector drawings of figures/
--  * the "Requirements" sections become requirement cards, one per group
--  * tables get the whitepaper's table environment and a numbered caption

local stringify = pandoc.utils.stringify

local function latex(blocks)
  local s = pandoc.write(pandoc.Pandoc(blocks), "latex")
  return (s:gsub("%s+$", ""))
end

local function inline_latex(inlines)
  return latex({ pandoc.Plain(inlines) })
end

---------------------------------------------------------------- headings
-- level of every heading, so a reference names a chapter or a section
local levels = {}

local function collect(doc)
  doc:walk({
    Header = function(h)
      if h.identifier ~= "" then levels[h.identifier] = h.level end
    end,
  })
end

---------------------------------------------------------------- references
local WORD = { fig = "Figure", tbl = "Table" }

local function ref_word(id)
  local kind = id:match("^(%a+):")
  if kind == "sec" then
    return (levels[id] == 1) and "Chapter" or "Section"
  end
  return WORD[kind]
end

local function Cite(c)
  local parts = {}
  for _, cit in ipairs(c.citations) do
    local id = cit.id
    local word = ref_word(id)
    if not word then return nil end
    parts[#parts + 1] = word .. "~\\ref{" .. id .. "}"
  end
  local out
  if #parts == 1 then
    out = parts[1]
  else
    out = table.concat(parts, ", ", 1, #parts - 1) .. " and " .. parts[#parts]
  end
  return pandoc.RawInline("latex", out)
end

---------------------------------------------------------------- figures
-- source/ names each figure by its identifier; FIGFILE maps it to a drawing
local function figure_latex(id, src, caption_inlines, width)
  local w = width or "\\linewidth"
  local body
  if src:match("%.tex$") then
    -- a drawing kept as TikZ source
    body = "\\input{" .. src .. "}"
  else
    body = "\\includegraphics[width=" .. w .. ",height=0.46\\textheight,keepaspectratio]{" .. src .. "}"
  end
  local lines = {
    "\\begin{figure}[tbp]",
    "\\centering",
    body,
    "\\caption{" .. inline_latex(caption_inlines) .. "}",
  }
  if id and id ~= "" then lines[#lines + 1] = "\\label{" .. id .. "}" end
  lines[#lines + 1] = "\\end{figure}"
  return pandoc.RawBlock("latex", table.concat(lines, "\n"))
end

local function Figure(f)
  local img
  f:walk({ Image = function(i) img = i end })
  if not img then return nil end
  local caption = {}
  for _, b in ipairs(f.caption.long) do
    for _, x in ipairs(b.content or {}) do caption[#caption + 1] = x end
  end
  if #caption == 0 then caption = img.caption end
  local id = f.identifier ~= "" and f.identifier or img.identifier
  local width = img.attributes and img.attributes["texwidth"]
  return figure_latex(id, img.src, caption, width)
end

---------------------------------------------------------------- tables
local function Table(t)
  -- "Caption {#tbl:id widths=...}": keep the caption, take the identifier
  local id
  local cap = {}
  for _, b in ipairs(t.caption.long) do
    for _, x in ipairs(b.content or {}) do cap[#cap + 1] = x end
  end
  local cut = nil
  for i, x in ipairs(cap) do
    if x.t == "Str" and x.text:match("^{#tbl:") then
      id = x.text:match("^{#(tbl:[%w%-]+)")
      cut = i
      break
    end
  end
  if cut then
    local kept = {}
    for i = 1, cut - 1 do kept[#kept + 1] = cap[i] end
    while #kept > 0 and (kept[#kept].t == "Space" or kept[#kept].t == "SoftBreak") do
      table.remove(kept)
    end
    cap = kept
  end
  if id == nil and t.identifier ~= "" then id = t.identifier end
  -- the label rides in the caption, which longtable sets in the table's head
  if id then cap[#cap + 1] = pandoc.RawInline("latex", "\\label{" .. id .. "}") end
  t.caption = { long = { pandoc.Plain(cap) } }
  t.attr = pandoc.Attr("", {}, {})
  -- header cells in bold
  for _, row in ipairs(t.head.rows) do
    for _, cell in ipairs(row.cells) do
      cell.contents = pandoc.Blocks(cell.contents):walk({
        Plain = function(p) return pandoc.Plain({ pandoc.Strong(p.content) }) end,
        Para = function(p) return pandoc.Para({ pandoc.Strong(p.content) }) end,
      })
    end
  end
  local wide = #t.colspecs >= 5
  local open = "\\begin{wptable}" .. (wide and "\\footnotesize" or "")
  return { pandoc.RawBlock("latex", open), t, pandoc.RawBlock("latex", "\\end{wptable}") }
end

---------------------------------------------------------------- requirements
local function is_group_title(b)
  return b and (b.t == "Para" or b.t == "Plain") and #b.content == 1 and b.content[1].t == "Strong"
end

local function req_item(item)
  -- an item starts with **Name.** followed by the statement
  local first = item[1]
  if not first or (first.t ~= "Plain" and first.t ~= "Para") or first.content[1].t ~= "Strong" then
    return "\\reqitem{}{" .. latex(item) .. "}"
  end
  local name = stringify(first.content[1]):gsub("%.%s*$", "")
  local rest = {}
  for i = 2, #first.content do rest[#rest + 1] = first.content[i] end
  while #rest > 0 and (rest[1].t == "Space" or rest[1].t == "SoftBreak") do table.remove(rest, 1) end
  local body = { pandoc.Plain(rest) }
  for i = 2, #item do body[#body + 1] = item[i] end
  local esc = name:gsub("([#%%&_{}%$])", "\\%1")
  return "\\reqitem{" .. esc .. "}{" .. latex(body) .. "}"
end

local function requirements(blocks)
  local out, i = {}, 1
  local in_reqs, req_level = false, nil
  while i <= #blocks do
    local b = blocks[i]
    if b.t == "Header" then
      if in_reqs and b.level <= req_level then in_reqs = false end
      if stringify(b.content):match("^Requirements") then
        in_reqs, req_level = true, b.level
      end
      out[#out + 1] = b
    elseif in_reqs and is_group_title(b) and blocks[i + 1] and blocks[i + 1].t == "BulletList" then
      local title = inline_latex(b.content[1].content)
      local items = {}
      for _, it in ipairs(blocks[i + 1].content) do items[#items + 1] = req_item(it) end
      out[#out + 1] = pandoc.RawBlock("latex",
        "\\begin{reqgroup}{" .. title .. "}\n" .. table.concat(items, "\n") .. "\n\\end{reqgroup}")
      i = i + 1
    elseif in_reqs and b.t == "BulletList" then
      local items = {}
      for _, it in ipairs(b.content) do items[#items + 1] = req_item(it) end
      out[#out + 1] = pandoc.RawBlock("latex",
        "\\begin{reqgroup}{}\n" .. table.concat(items, "\n") .. "\n\\end{reqgroup}")
    else
      out[#out + 1] = b
    end
    i = i + 1
  end
  return out
end

---------------------------------------------------------------- document
function Pandoc(doc)
  collect(doc)
  doc = doc:walk({ Cite = Cite, Figure = Figure, Table = Table })
  doc.blocks = requirements(doc.blocks)
  return doc
end
