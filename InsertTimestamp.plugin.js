/**
 * @name InsertTimestamps
 * @author Robustic
 * @authorId 940193857579122718
 * @description Allows you to insert timestamp markdown with a convenient chat bar button
 * @version 1.0.0
 */

"use strict";

// Component & Webpack Destructuring
var { useState, useMemo } = BdApi.React;
var { Filters } = BdApi.Webpack;
var { Button, Tooltip, Select } = BdApi.Components;

var [CalendarIcon] = BdApi.Webpack.getBulk(
  { filter: Filters.byStrings("M7 1a1 1 0 0 1 1 1v.75c0"), searchExports: true }
);

var Modal = BdApi.Webpack.getByKeys("Modal")?.Modal;
var openModal = BdApi.Webpack.getByKeys("openModal")?.openModal;
var Parser = BdApi.Webpack.getByKeys("parseTopic");
var PreloadedUserSettings = BdApi.Webpack.getModule((m) => m.ProtoClass?.typeName?.endsWith("PreloadedUserSettings"), {
  searchExports: true
});

var ButtonWrapperClasses = BdApi.Webpack.getByKeys("buttonWrapper", "buttonContent") || {};
var ButtonClasses = BdApi.Webpack.getByKeys("emojiButton", "stickerButton") || {};
var IconClasses = BdApi.Webpack.getByKeys("iconContainer", "trinketsIcon") || {};

var cl = (...names) => names.map((n) => `vbd-its-${n}`).join(" ");

var FormatTypes = ["", "t", "T", "d", "D", "f", "F", "R"];

function SafeCalendarIcon() {
  if (CalendarIcon) {
    return BdApi.React.createElement(CalendarIcon, null);
  }
  return BdApi.React.createElement("span", { style: { fontSize: "16px", lineHeight: "1" } }, "📅");
}

function getFallbackText(dateObj, fmt) {
  switch (fmt) {
    case "t": return dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    case "T": return dateObj.toLocaleTimeString();
    case "d": return dateObj.toLocaleDateString();
    case "D": return dateObj.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
    case "f": return `${dateObj.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })} ${dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    case "F": return `${dateObj.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })} ${dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    case "R": return "Relative Time";
    default: return `${dateObj.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })} ${dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
}

function PickerModal({ rootProps }) {
  const [value, setValue] = useState();
  const [format, setFormat] = useState("");
  
  const targetDate = useMemo(() => value ? new Date(value) : new Date(), [value]);
  const time = Math.round(targetDate.getTime() / 1e3);
  const formatTimestamp = (time2, format2) => `<t:${time2}${format2 ? `:${format2}` : ""}>`;

  const [formatted, rendered] = useMemo(() => {
    const formatted2 = formatTimestamp(time, format);
    const parsed = Parser?.parse ? Parser.parse(formatted2) : getFallbackText(targetDate, format);
    return [formatted2, parsed];
  }, [time, format, targetDate]);

  const selectOptions = useMemo(() => {
    return FormatTypes.map((fmt) => {
      return {
        label: getFallbackText(targetDate, fmt),
        value: fmt
      };
    });
  }, [targetDate]);

  const isLightTheme = PreloadedUserSettings?.getCurrentValue?.()?.appearance?.theme === 2;

  return BdApi.React.createElement(
    Modal || "div",
    {
      title: "Timestamp Picker",
      actions: [{
        variant: "primary",
        text: "Insert",
        onClick: () => {
          const ComponentDispatch = BdApi.Webpack.getModule((m) => m.emitter?._events?.INSERT_TEXT, {
            searchExports: true
          });
          ComponentDispatch?.dispatchToLastSubscribed("INSERT_TEXT", {
            rawText: formatted + " ",
            plainText: formatted + " "
          });
          rootProps?.onClose?.();
        }
      }],
      ...rootProps
    },
    BdApi.React.createElement(BdApi.React.Fragment, null, 
      BdApi.React.createElement(
        "input",
        {
          type: "datetime-local",
          value,
          className: cl("datetime-input"),
          onChange: (e) => setValue(e.currentTarget.value),
          style: {
            colorScheme: isLightTheme ? "light" : "dark"
          }
        }
      ), 
      BdApi.React.createElement("div", { className: cl("format-title") }, "TIMESTAMP FORMAT"), 
      BdApi.React.createElement(
        "div",
        { style: { margin: "8px 0 16px 0" } },
        Select
          ? BdApi.React.createElement(Select, {
              options: selectOptions,
              isSelected: (v) => v === format,
              select: (v) => setFormat(v),
              serialize: (v) => String(v)
            })
          : BdApi.React.createElement(
              "select",
              {
                className: cl("fallback-select"),
                value: format,
                onChange: (e) => setFormat(e.target.value)
              },
              selectOptions.map((opt) => BdApi.React.createElement("option", { key: opt.value, value: opt.value }, opt.label))
            )
      ),
      BdApi.React.createElement("div", { className: cl("preview-title") }, "PREVIEW"), 
      BdApi.React.createElement("div", { className: cl("preview-text") }, rendered, " (", formatted, ")")
    )
  );
}

function ChatBarComponent() {
  return BdApi.React.createElement(Tooltip, { text: "Insert Timestamp" }, ({ onMouseEnter, onMouseLeave }) => BdApi.React.createElement(
    Button,
    {
      className: cl("text-area-button"),
      "aria-haspopup": "dialog",
      "aria-label": "",
      size: "",
      look: Button?.Looks?.BLANK,
      onMouseEnter,
      onMouseLeave,
      onClick: () => {
        if (typeof openModal === "function") {
          openModal((props) => BdApi.React.createElement(PickerModal, { rootProps: props }));
        }
      }
    },
    BdApi.React.createElement(
      "div",
      {
        className: `${ButtonWrapperClasses.buttonWrapper || ""} ${ButtonClasses.button || ""} ${ButtonWrapperClasses.button || ""}`
      },
      BdApi.React.createElement("div", { className: IconClasses.iconContainer || "" }, BdApi.React.createElement(SafeCalendarIcon, null))
    )
  ));
}

function findInReactTree(root, filter) {
  return BdApi.Utils.findInTree(root, filter, {
    walkable: ["children", "props"]
  });
}

// CSS with proper Discord variable fallbacks
var styles_default = `
.vbd-its-datetime-input,
.vbd-its-fallback-select {
    position: relative;
    background-color: var(--input-background, var(--background-tertiary, #1e1f22));
    color: var(--text-normal, #dbdee1);
    width: 100%;
    padding: 10px 14px;
    margin: 8px 0 16px 0;
    outline: none;
    border: 1px solid var(--input-border, rgba(0, 0, 0, 0.3));
    border-radius: 4px;
    font-weight: 500;
    font-style: inherit;
    font-size: 14px;
    box-sizing: border-box;
    transition: border-color 0.2s ease-in-out;
}

.vbd-its-text-area-button {
    margin-left: -25px;
    margin-right: -25px;
}
.vbd-its-datetime-input:focus,
.vbd-its-fallback-select:focus {
    border-color: var(--brand-500, #5865f2);
}

.vbd-its-preview-title,
.vbd-its-format-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--header-secondary, #b5bac1);
    text-transform: uppercase;
    letter-spacing: 0.02em;
    margin-top: 8px;
}

.vbd-its-preview-text {
    margin-top: 8px;
    margin-bottom: 16px;
    font-size: 14px;
    color: var(--text-normal, #dbdee1);
    background-color: var(--background-secondary, #2b2d31);
    padding: 10px 12px;
    border-radius: 4px;
}
`;

function start() {
  BdApi.DOM.addStyle("vbd-st", styles_default);

  const ChannelTextAreaButtons = BdApi.Webpack.getModule((m) =>
    m?.type && typeof m.type === "function" && m.type.toString().includes("emoji")
  );

  if (!ChannelTextAreaButtons) return;

  BdApi.Patcher.after("vbd-st", ChannelTextAreaButtons, "type", (_this, [{ disabled } = {}], res) => {
    if (disabled || !res) return;

    const buttons = findInReactTree(res, (n) => Array.isArray(n) && n.some((e) => e?.key === "emoji"));
    
    if (!Array.isArray(buttons)) return;

    const alreadyInserted = buttons.some((e) => e?.type === ChatBarComponent);
    if (!alreadyInserted) {
      buttons.unshift(BdApi.React.createElement(ChatBarComponent, null));
    }
  });
}

function stop() {
  BdApi.DOM.removeStyle("vbd-st");
  BdApi.Patcher.unpatchAll("vbd-st");
}

module.exports = () => ({
  start,
  stop
});