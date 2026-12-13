"use client";
import { jsxs as l, jsx as e, Fragment as ve } from "react/jsx-runtime";
import { useRef as U, useCallback as ee, forwardRef as B, useState as D, useId as J, useEffect as V, createContext as xe, useContext as ze, isValidElement as Ie, cloneElement as Te, Children as et } from "react";
import { createPortal as fe } from "react-dom";
const tt = () => {
  const t = U(null);
  return { playPremiumTick: ee(() => {
    if (!(typeof window > "u" || window.matchMedia("(prefers-reduced-motion: reduce)").matches))
      try {
        if (!t.current) {
          const c = window.AudioContext || window.webkitAudioContext;
          if (!c) return;
          t.current = new c();
        }
        const o = t.current;
        o.state === "suspended" && o.resume();
        const i = o.createOscillator(), r = o.createGain();
        i.type = "sine", i.frequency.setValueAtTime(800, o.currentTime), i.frequency.exponentialRampToValueAtTime(50, o.currentTime + 0.05), r.gain.setValueAtTime(0.3, o.currentTime), r.gain.exponentialRampToValueAtTime(0.01, o.currentTime + 0.05), i.connect(r), r.connect(o.destination), i.start(), i.stop(o.currentTime + 0.05), navigator.vibrate && navigator.vibrate(10);
      } catch {
        console.error("AudioContext fail inside haptic execution.");
      }
  }, []) };
}, nt = "_button_mhooe_6", ot = "_size_sm_mhooe_24", st = "_size_md_mhooe_30", it = "_size_lg_mhooe_36", rt = "_iconOnly_mhooe_43", at = "_variant_primary_mhooe_62", ct = "_variant_secondary_mhooe_79", lt = "_variant_outline_mhooe_93", dt = "_variant_destructive_mhooe_105", _t = "_variant_ghost_mhooe_116", ut = "_spinner_mhooe_140", oe = {
  button: nt,
  size_sm: ot,
  size_md: st,
  size_lg: it,
  iconOnly: rt,
  variant_primary: at,
  variant_secondary: ct,
  variant_outline: lt,
  variant_destructive: dt,
  variant_ghost: _t,
  spinner: ut,
  "chiti-spin": "_chiti-spin_mhooe_1"
};
function pt(t = "primary") {
  switch (t) {
    case "cinematic":
      return "primary";
    case "glass":
    case "saas":
      return "secondary";
    case "error":
      return "destructive";
    default:
      return t;
  }
}
const Ic = B(function({
  as: n,
  variant: s = "primary",
  size: o = "md",
  loading: i = !1,
  audioHapticTick: r = !0,
  leftIcon: c,
  rightIcon: a,
  iconOnly: d = !1,
  disabled: y = !1,
  children: p,
  className: m = "",
  onClick: u,
  ...h
}, _) {
  const v = n || "button", { playPremiumTick: f } = tt(), N = pt(s), b = oe[`variant_${N}`] || oe.variant_primary, w = oe[`size_${o}`] || oe.size_md, g = d ? oe.iconOnly : "", $ = [
    oe.button,
    b,
    w,
    g,
    m
  ].filter(Boolean).join(" "), L = (T) => {
    r && !y && !i && f(), u && u(T);
  }, C = v === "button" ? {
    type: h.type || "button",
    disabled: y || i
  } : {
    ...v === "a" ? {} : { role: "button" },
    "aria-disabled": y || i ? !0 : void 0
  };
  return /* @__PURE__ */ l(
    v,
    {
      ref: _,
      className: $,
      onClick: L,
      "aria-busy": i ? !0 : void 0,
      ...C,
      ...h,
      children: [
        i ? /* @__PURE__ */ e("span", { className: oe.spinner, "aria-hidden": "true" }) : c && /* @__PURE__ */ e("span", { className: oe.iconSlot, children: c }),
        p,
        !i && a && /* @__PURE__ */ e("span", { className: oe.iconSlot, children: a })
      ]
    }
  );
}), mt = "_card_10y3d_6", ht = "_variant_default_10y3d_20", yt = "_variant_glass_10y3d_26", vt = "_variant_elevated_10y3d_34", ft = "_variant_outlined_10y3d_40", bt = "_padding_none_10y3d_47", gt = "_padding_sm_10y3d_51", $t = "_padding_md_10y3d_55", kt = "_padding_lg_10y3d_59", Nt = "_hoverable_10y3d_64", wt = "_glow_10y3d_80", Ct = "_tiltable_10y3d_94", xt = "_header_10y3d_112", zt = "_headerTextGroup_10y3d_125", It = "_title_10y3d_131", Tt = "_description_10y3d_141", Bt = "_body_10y3d_149", Lt = "_hasCompoundSlots_10y3d_159", Dt = "_footer_10y3d_163", G = {
  card: mt,
  variant_default: ht,
  variant_glass: yt,
  variant_elevated: vt,
  variant_outlined: ft,
  padding_none: bt,
  padding_sm: gt,
  padding_md: $t,
  padding_lg: kt,
  hoverable: Nt,
  glow: wt,
  tiltable: Ct,
  header: xt,
  headerTextGroup: zt,
  title: It,
  description: Tt,
  body: Bt,
  hasCompoundSlots: Lt,
  footer: Dt
}, St = ({
  title: t,
  description: n,
  action: s,
  children: o,
  className: i = "",
  as: r = "div",
  ...c
}) => /* @__PURE__ */ e(r, { className: `${G.header} ${i}`, ...c, children: o || /* @__PURE__ */ l(ve, { children: [
  /* @__PURE__ */ l("div", { className: G.headerTextGroup, children: [
    t && (typeof t == "string" ? /* @__PURE__ */ e("h3", { className: G.title, children: t }) : t),
    n && (typeof n == "string" ? /* @__PURE__ */ e("p", { className: G.description, children: n }) : n)
  ] }),
  s && /* @__PURE__ */ e("div", { className: G.headerAction, children: s })
] }) }), Et = ({
  children: t,
  className: n = "",
  as: s = "h3",
  ...o
}) => /* @__PURE__ */ e(s, { className: `${G.title} ${n}`, ...o, children: t }), Mt = ({
  children: t,
  className: n = "",
  as: s = "p",
  ...o
}) => /* @__PURE__ */ e(s, { className: `${G.description} ${n}`, ...o, children: t }), jt = ({
  children: t,
  className: n = "",
  as: s = "div",
  ...o
}) => /* @__PURE__ */ e(s, { className: `${G.body} ${n}`, ...o, children: t }), At = ({
  children: t,
  className: n = "",
  as: s = "div",
  ...o
}) => /* @__PURE__ */ e(s, { className: `${G.footer} ${n}`, ...o, children: t }), Be = B(
  ({
    variant: t = "default",
    padding: n = "md",
    hover: s = !1,
    glow: o = !1,
    tilt: i = !1,
    as: r = "div",
    className: c = "",
    children: a,
    style: d = {},
    onMouseMove: y,
    onMouseLeave: p,
    ...m
  }, u) => {
    const h = U(null), [_, v] = D(""), f = ee(
      ($) => {
        if (!i) return;
        const L = h.current;
        if (!L || typeof window < "u" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        const z = L.getBoundingClientRect(), C = $.clientX - z.left, T = $.clientY - z.top, k = z.width / 2, S = z.height / 2, H = (T - S) / S * -7, O = (C - k) / k * 7;
        v(`perspective(1000px) rotateX(${H.toFixed(2)}deg) rotateY(${O.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`), y && y($);
      },
      [i, y]
    ), N = ee(
      ($) => {
        i && v("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)"), p && p($);
      },
      [i, p]
    ), b = G[`variant_${t}`] || G.variant_default, w = G[`padding_${n}`] || G.padding_md, g = ee(
      ($) => {
        h.current = $, typeof u == "function" ? u($) : u && (u.current = $);
      },
      [u]
    );
    return /* @__PURE__ */ e(
      r,
      {
        ref: g,
        className: `
          ${G.card}
          ${b}
          ${w}
          ${s ? G.hoverable : ""}
          ${o ? G.glow : ""}
          ${i ? G.tiltable : ""}
          ${c}
        `.trim(),
        style: {
          ...d,
          ...i && _ ? { transform: _ } : {}
        },
        onMouseMove: f,
        onMouseLeave: N,
        ...m,
        children: a
      }
    );
  }
);
Be.displayName = "ChitiCard";
const he = Be;
he.Header = St;
he.Title = Et;
he.Description = Mt;
he.Body = jt;
he.Footer = At;
const Rt = "_skeleton_n92zx_6", Ft = "_variant_text_n92zx_14", Gt = "_variant_circular_n92zx_19", Ht = "_variant_rectangular_n92zx_24", qt = "_shimmer_n92zx_1", Wt = "_skeleton_noAnimation_n92zx_45", ge = {
  skeleton: Rt,
  variant_text: Ft,
  variant_circular: Gt,
  variant_rectangular: Ht,
  shimmer: qt,
  skeleton_noAnimation: Wt
}, Le = B(({
  variant: t = "rectangular",
  width: n,
  height: s,
  borderRadius: o,
  animate: i = !0,
  className: r = "",
  style: c,
  ...a
}, d) => {
  const y = {
    ...c,
    width: n !== void 0 ? typeof n == "number" ? `${n}px` : n : void 0,
    height: s !== void 0 ? typeof s == "number" ? `${s}px` : s : void 0,
    borderRadius: o !== void 0 ? typeof o == "number" ? `${o}px` : o : void 0
  }, p = ge[`variant_${t}`], m = i ? "" : ge.skeleton_noAnimation;
  return /* @__PURE__ */ e(
    "div",
    {
      ref: d,
      role: "status",
      "aria-label": "Loading content",
      "aria-busy": "true",
      style: y,
      className: `${ge.skeleton} ${p} ${m} ${r}`.trim(),
      ...a
    }
  );
});
Le.displayName = "ChitiSkeleton";
const Tc = Le, Vt = "_container_1j431_6", Ot = "_label_1j431_15", Kt = "_requiredIndicator_1j431_26", Pt = "_controlWrapper_1j431_31", Yt = "_input_1j431_38", Ut = "_size_sm_1j431_54", Jt = "_size_md_1j431_60", Xt = "_size_lg_1j431_66", Zt = "_withLeftIcon_1j431_73", Qt = "_withRightIcon_1j431_83", en = "_input_error_1j431_100", tn = "_input_disabled_1j431_121", nn = "_iconSlot_1j431_129", on = "_iconSlot_left_1j431_141", sn = "_iconSlot_right_1j431_148", rn = "_iconSlot_interactive_1j431_155", an = "_helperText_1j431_169", cn = "_errorMessage_1j431_176", R = {
  container: Vt,
  label: Ot,
  requiredIndicator: Kt,
  controlWrapper: Pt,
  input: Yt,
  size_sm: Ut,
  size_md: Jt,
  size_lg: Xt,
  withLeftIcon: Zt,
  withRightIcon: Qt,
  input_error: en,
  input_disabled: tn,
  iconSlot: nn,
  iconSlot_left: on,
  iconSlot_right: sn,
  iconSlot_interactive: rn,
  helperText: an,
  errorMessage: cn
}, ln = B(
  ({
    id: t,
    label: n,
    helperText: s,
    errorMessage: o,
    error: i = !1,
    size: r = "md",
    leftIcon: c,
    rightIcon: a,
    onRightIconClick: d,
    className: y,
    containerClassName: p,
    disabled: m,
    required: u,
    ...h
  }, _) => {
    const v = J(), f = t || `chiti-input-${v}`, N = `${f}-helper`, b = `${f}-error`, w = !!(i || o), g = [
      w && o ? b : null,
      s ? N : null
    ].filter(Boolean).join(" ") || void 0, $ = R[`size_${r}`] || R.size_md;
    return /* @__PURE__ */ l("div", { className: `${R.container} ${p || ""}`, children: [
      n && /* @__PURE__ */ l("label", { htmlFor: f, className: R.label, children: [
        n,
        u && /* @__PURE__ */ e("span", { className: R.requiredIndicator, "aria-hidden": "true", children: "*" })
      ] }),
      /* @__PURE__ */ l("div", { className: R.controlWrapper, children: [
        c && /* @__PURE__ */ e("span", { className: `${R.iconSlot} ${R.iconSlot_left}`, "aria-hidden": "true", children: c }),
        /* @__PURE__ */ e(
          "input",
          {
            ref: _,
            id: f,
            disabled: m,
            required: u,
            "aria-required": u ? "true" : void 0,
            "aria-invalid": w ? "true" : void 0,
            "aria-describedby": g,
            className: `
              ${R.input}
              ${$}
              ${c ? R.withLeftIcon : ""}
              ${a ? R.withRightIcon : ""}
              ${w ? R.input_error : ""}
              ${m ? R.input_disabled : ""}
              ${y || ""}
            `.trim(),
            ...h
          }
        ),
        a && /* @__PURE__ */ e(
          "span",
          {
            className: `
                ${R.iconSlot} 
                ${R.iconSlot_right} 
                ${d ? R.iconSlot_interactive : ""}
              `.trim(),
            onClick: d,
            role: d ? "button" : void 0,
            tabIndex: d ? 0 : void 0,
            onKeyDown: d ? (L) => {
              (L.key === "Enter" || L.key === " ") && (L.preventDefault(), d());
            } : void 0,
            children: a
          }
        )
      ] }),
      w && o ? /* @__PURE__ */ l("div", { id: b, className: R.errorMessage, role: "alert", "aria-live": "assertive", children: [
        /* @__PURE__ */ l(
          "svg",
          {
            width: "14",
            height: "14",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            "aria-hidden": "true",
            children: [
              /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
              /* @__PURE__ */ e("line", { x1: "12", y1: "8", x2: "12", y2: "12" }),
              /* @__PURE__ */ e("line", { x1: "12", y1: "16", x2: "12.01", y2: "16" })
            ]
          }
        ),
        /* @__PURE__ */ e("span", { children: o })
      ] }) : s ? /* @__PURE__ */ e("div", { id: N, className: R.helperText, children: s }) : null
    ] });
  }
);
ln.displayName = "ChitiInput";
const dn = "_container_mrf8z_6", _n = "_container_disabled_mrf8z_14", un = "_textGroup_mrf8z_19", pn = "_label_mrf8z_25", mn = "_description_mrf8z_33", hn = "_hiddenInput_mrf8z_41", yn = "_track_mrf8z_54", vn = "_track_checked_mrf8z_64", fn = "_thumb_mrf8z_69", bn = "_size_sm_mrf8z_79", gn = "_checked_mrf8z_88", $n = "_size_md_mrf8z_93", kn = "_size_lg_mrf8z_107", X = {
  container: dn,
  container_disabled: _n,
  textGroup: un,
  label: pn,
  description: mn,
  hiddenInput: hn,
  track: yn,
  track_checked: vn,
  thumb: fn,
  size_sm: bn,
  checked: gn,
  size_md: $n,
  size_lg: kn
}, Nn = B(
  ({
    size: t = "md",
    checked: n,
    defaultChecked: s = !1,
    label: o,
    description: i,
    onToggle: r,
    onChange: c,
    disabled: a = !1,
    className: d = "",
    id: y,
    ...p
  }, m) => {
    const u = n !== void 0, [h, _] = D(s), v = u ? n : h, f = J(), N = y || `chiti-toggle-${f}`, b = `${N}-desc`, w = ($) => {
      if (a) return;
      const L = $.target.checked;
      u || _(L), r && r(L), c && c(L);
    }, g = X[`size_${t}`] || X.size_md;
    return /* @__PURE__ */ l(
      "label",
      {
        htmlFor: N,
        className: `
          ${X.container}
          ${g}
          ${v ? X.checked : ""}
          ${a ? X.container_disabled : ""}
          ${d}
        `.trim(),
        children: [
          /* @__PURE__ */ e(
            "input",
            {
              ref: m,
              id: N,
              type: "checkbox",
              role: "switch",
              "aria-checked": v,
              "aria-describedby": i ? b : void 0,
              checked: v,
              disabled: a,
              onChange: w,
              className: X.hiddenInput,
              ...p
            }
          ),
          /* @__PURE__ */ e(
            "span",
            {
              className: `
            ${X.track}
            ${v ? X.track_checked : ""}
          `.trim(),
              "aria-hidden": "true",
              children: /* @__PURE__ */ e("span", { className: X.thumb })
            }
          ),
          (o || i) && /* @__PURE__ */ l("div", { className: X.textGroup, children: [
            o && /* @__PURE__ */ e("span", { className: X.label, children: o }),
            i && /* @__PURE__ */ e("span", { id: b, className: X.description, children: i })
          ] })
        ]
      }
    );
  }
);
Nn.displayName = "ChitiToggle";
const wn = "_badge_31noy_6", Cn = "_size_sm_31noy_21", xn = "_size_md_31noy_28", zn = "_variant_default_31noy_36", In = "_variant_success_31noy_42", Tn = "_variant_warning_31noy_48", Bn = "_variant_error_31noy_54", Ln = "_variant_info_31noy_60", Dn = "_variant_brand_31noy_66", Sn = "_dot_31noy_73", En = "_dot_default_31noy_80", Mn = "_dot_success_31noy_81", jn = "_dot_warning_31noy_82", An = "_dot_error_31noy_83", Rn = "_dot_info_31noy_84", Fn = "_dot_brand_31noy_85", Gn = "_pulse_31noy_88", se = {
  badge: wn,
  size_sm: Cn,
  size_md: xn,
  variant_default: zn,
  variant_success: In,
  variant_warning: Tn,
  variant_error: Bn,
  variant_info: Ln,
  variant_brand: Dn,
  dot: Sn,
  dot_default: En,
  dot_success: Mn,
  dot_warning: jn,
  dot_error: An,
  dot_info: Rn,
  dot_brand: Fn,
  pulse: Gn,
  "badge-dot-pulse": "_badge-dot-pulse_31noy_1"
}, Hn = B(
  ({
    variant: t = "default",
    size: n = "md",
    dot: s = !1,
    pulse: o = !1,
    icon: i,
    className: r = "",
    children: c,
    ...a
  }, d) => {
    const y = t === "warn" ? "warning" : t, p = se[`variant_${y}`] || se.variant_default, m = se[`size_${n}`] || se.size_md, u = se[`dot_${y}`] || se.dot_default;
    return /* @__PURE__ */ l(
      "span",
      {
        ref: d,
        className: `
          ${se.badge}
          ${p}
          ${m}
          ${r}
        `.trim(),
        ...a,
        children: [
          s && /* @__PURE__ */ e(
            "span",
            {
              className: `
              ${se.dot}
              ${u}
              ${o ? se.pulse : ""}
            `.trim(),
              "aria-hidden": "true"
            }
          ),
          i && /* @__PURE__ */ e("span", { "aria-hidden": "true", children: i }),
          /* @__PURE__ */ e("span", { children: c })
        ]
      }
    );
  }
);
Hn.displayName = "ChitiBadge";
const qn = "_backdrop_mi9j7_6", Wn = "_modal_mi9j7_21", Vn = "_size_sm_mi9j7_36", On = "_size_md_mi9j7_40", Kn = "_size_lg_mi9j7_44", Pn = "_size_xl_mi9j7_48", Yn = "_header_mi9j7_53", Un = "_headerContent_mi9j7_62", Jn = "_title_mi9j7_68", Xn = "_description_mi9j7_78", Zn = "_closeButton_mi9j7_86", Qn = "_body_mi9j7_112", eo = "_footer_mi9j7_123", ne = {
  backdrop: qn,
  "modal-fade-in": "_modal-fade-in_mi9j7_1",
  modal: Wn,
  "modal-scale-in": "_modal-scale-in_mi9j7_1",
  size_sm: Vn,
  size_md: On,
  size_lg: Kn,
  size_xl: Pn,
  header: Yn,
  headerContent: Un,
  title: Jn,
  description: Xn,
  closeButton: Zn,
  body: Qn,
  footer: eo
}, to = ({
  title: t,
  description: n,
  onClose: s,
  children: o,
  className: i = "",
  ...r
}) => /* @__PURE__ */ e("div", { className: `${ne.header} ${i}`, ...r, children: o || /* @__PURE__ */ l(ve, { children: [
  /* @__PURE__ */ l("div", { className: ne.headerContent, children: [
    t && (typeof t == "string" ? /* @__PURE__ */ e("h3", { className: ne.title, children: t }) : t),
    n && (typeof n == "string" ? /* @__PURE__ */ e("p", { className: ne.description, children: n }) : n)
  ] }),
  s && /* @__PURE__ */ e(
    "button",
    {
      type: "button",
      onClick: s,
      className: ne.closeButton,
      "aria-label": "Close dialog",
      children: /* @__PURE__ */ l("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
        /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
        /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
      ] })
    }
  )
] }) }), no = ({
  children: t,
  className: n = "",
  ...s
}) => /* @__PURE__ */ e("div", { className: `${ne.body} ${n}`, ...s, children: t }), oo = ({
  children: t,
  className: n = "",
  ...s
}) => /* @__PURE__ */ e("div", { className: `${ne.footer} ${n}`, ...s, children: t }), De = ({
  open: t,
  onClose: n,
  size: s = "md",
  preventCloseOnBackdropClick: o = !1,
  className: i = "",
  children: r
}) => {
  const c = U(null), a = U(null), d = J(), y = J();
  V(() => {
    if (!t) return;
    a.current = document.activeElement;
    const h = document.body.style.overflow;
    return document.body.style.overflow = "hidden", () => {
      var _, v;
      document.body.style.overflow = h, (v = (_ = a.current) == null ? void 0 : _.focus) == null || v.call(_);
    };
  }, [t]), V(() => {
    if (!t) return;
    const h = (_) => {
      if (_.key === "Escape") {
        _.preventDefault(), n();
        return;
      }
      if (_.key === "Tab") {
        const v = c.current;
        if (!v) return;
        const f = v.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (f.length === 0) return;
        const N = f[0], b = f[f.length - 1];
        _.shiftKey ? document.activeElement === N && (_.preventDefault(), b.focus()) : document.activeElement === b && (_.preventDefault(), N.focus());
      }
    };
    return window.addEventListener("keydown", h), () => window.removeEventListener("keydown", h);
  }, [t, n]), V(() => {
    if (t && c.current) {
      const h = c.current.querySelector(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      h && h.focus();
    }
  }, [t]);
  const p = (h) => {
    o || h.target === h.currentTarget && n();
  };
  if (!t) return null;
  const m = ne[`size_${s}`] || ne.size_md, u = /* @__PURE__ */ e(
    "div",
    {
      className: ne.backdrop,
      onClick: p,
      children: /* @__PURE__ */ e(
        "div",
        {
          ref: c,
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": d,
          "aria-describedby": y,
          className: `${ne.modal} ${m} ${i}`.trim(),
          onClick: (h) => h.stopPropagation(),
          children: r
        }
      )
    }
  );
  return typeof document < "u" ? fe(u, document.body) : u;
};
De.displayName = "ChitiModal";
const ke = De;
ke.Header = to;
ke.Body = no;
ke.Footer = oo;
const so = "_container_1dup9_6", io = "_tabList_1dup9_12", ro = "_variant_segmented_1dup9_19", ao = "_tab_1dup9_12", co = "_tab_active_1dup9_48", lo = "_variant_underline_1dup9_61", _o = "_tabPanel_1dup9_108", _e = {
  container: so,
  tabList: io,
  variant_segmented: ro,
  tab: ao,
  tab_active: co,
  variant_underline: lo,
  tabPanel: _o
}, Se = xe(null);
function Ne(t) {
  const n = ze(Se);
  if (!n)
    throw new Error(`${t} must be used within a <Tabs> container`);
  return n;
}
const Ee = B(({
  defaultValue: t,
  value: n,
  onValueChange: s,
  variant: o = "segmented",
  children: i,
  className: r = "",
  id: c,
  ...a
}, d) => {
  const [y, p] = D(t || ""), m = n !== void 0 ? n : y, u = J(), h = c || `chiti-tabs-${u.replace(/:/g, "")}`, _ = (v) => {
    n === void 0 && p(v), s == null || s(v);
  };
  return /* @__PURE__ */ e(Se.Provider, { value: { activeTab: m, setActiveTab: _, variant: o, baseId: h }, children: /* @__PURE__ */ e(
    "div",
    {
      ref: d,
      id: h,
      className: `${_e.container} ${r}`.trim(),
      ...a,
      children: i
    }
  ) });
});
Ee.displayName = "ChitiTabs";
const Me = B(({
  children: t,
  className: n = "",
  "aria-label": s,
  ...o
}, i) => {
  const { variant: r } = Ne("Tabs.List"), c = U(null), a = (p) => {
    c.current = p, typeof i == "function" ? i(p) : i && (i.current = p);
  }, d = (p) => {
    if (!c.current) return;
    const m = Array.from(c.current.querySelectorAll('[role="tab"]:not(:disabled)')), u = m.findIndex((_) => _ === document.activeElement);
    if (u === -1) return;
    let h = u;
    p.key === "ArrowRight" || p.key === "ArrowDown" ? (p.preventDefault(), h = (u + 1) % m.length, m[h].focus(), m[h].click()) : p.key === "ArrowLeft" || p.key === "ArrowUp" ? (p.preventDefault(), h = (u - 1 + m.length) % m.length, m[h].focus(), m[h].click()) : p.key === "Home" ? (p.preventDefault(), m[0].focus(), m[0].click()) : p.key === "End" && (p.preventDefault(), m[m.length - 1].focus(), m[m.length - 1].click());
  }, y = r === "underline" ? _e.variant_underline : _e.variant_segmented;
  return /* @__PURE__ */ e(
    "div",
    {
      ref: a,
      role: "tablist",
      "aria-label": s,
      onKeyDown: d,
      className: `${_e.tabList} ${y} ${n}`.trim(),
      ...o,
      children: t
    }
  );
});
Me.displayName = "ChitiTabList";
const je = B(({
  value: t,
  icon: n,
  children: s,
  className: o = "",
  disabled: i = !1,
  ...r
}, c) => {
  const { activeTab: a, setActiveTab: d, baseId: y } = Ne("Tabs.Tab"), p = a === t, m = `${y}-tab-${t}`, u = `${y}-panel-${t}`;
  return /* @__PURE__ */ l(
    "button",
    {
      ref: c,
      type: "button",
      role: "tab",
      id: m,
      "aria-selected": p,
      "aria-controls": u,
      tabIndex: p ? 0 : -1,
      disabled: i,
      onClick: () => !i && d(t),
      className: `${_e.tab} ${p ? _e.tab_active : ""} ${o}`.trim(),
      ...r,
      children: [
        n && /* @__PURE__ */ e("span", { "aria-hidden": "true", children: n }),
        s
      ]
    }
  );
});
je.displayName = "ChitiTab";
const Ae = B(({
  value: t,
  children: n,
  className: s = "",
  ...o
}, i) => {
  const { activeTab: r, baseId: c } = Ne("Tabs.Panel"), a = r === t, d = `${c}-tab-${t}`, y = `${c}-panel-${t}`;
  return a ? /* @__PURE__ */ e(
    "div",
    {
      ref: i,
      role: "tabpanel",
      id: y,
      "aria-labelledby": d,
      tabIndex: 0,
      className: `${_e.tabPanel} ${s}`.trim(),
      ...o,
      children: n
    }
  ) : null;
});
Ae.displayName = "ChitiTabPanel";
const Bc = Object.assign(Ee, {
  List: Me,
  Tab: je,
  Panel: Ae
}), uo = "_container_1s0nr_6", po = "_labelRow_1s0nr_15", mo = "_label_1s0nr_15", ho = "_requiredIndicator_1s0nr_27", yo = "_trigger_1s0nr_33", vo = "_trigger_open_1s0nr_55", fo = "_trigger_error_1s0nr_60", bo = "_size_sm_1s0nr_71", go = "_size_md_1s0nr_77", $o = "_size_lg_1s0nr_83", ko = "_label_sm_1s0nr_90", No = "_label_md_1s0nr_94", wo = "_label_lg_1s0nr_98", Co = "_valueContainer_1s0nr_102", xo = "_placeholder_1s0nr_111", zo = "_chevron_1s0nr_115", Io = "_chevron_rotated_1s0nr_124", To = "_dropdown_1s0nr_130", Bo = "_dropdownEnter_1s0nr_1", Lo = "_option_1s0nr_173", Do = "_option_disabled_1s0nr_186", So = "_option_focused_1s0nr_187", Eo = "_option_selected_1s0nr_191", Mo = "_optionContent_1s0nr_202", jo = "_checkIcon_1s0nr_208", Ao = "_helperText_1s0nr_214", Ro = "_errorMessage_1s0nr_220", E = {
  container: uo,
  labelRow: po,
  label: mo,
  requiredIndicator: ho,
  trigger: yo,
  trigger_open: vo,
  trigger_error: fo,
  size_sm: bo,
  size_md: go,
  size_lg: $o,
  label_sm: ko,
  label_md: No,
  label_lg: wo,
  valueContainer: Co,
  placeholder: xo,
  chevron: zo,
  chevron_rotated: Io,
  dropdown: To,
  dropdownEnter: Bo,
  option: Lo,
  option_disabled: Do,
  option_focused: So,
  option_selected: Eo,
  optionContent: Mo,
  checkIcon: jo,
  helperText: Ao,
  errorMessage: Ro
}, Fo = B(({
  options: t = [],
  value: n,
  defaultValue: s,
  onChange: o,
  placeholder: i = "Select an option...",
  label: r,
  helperText: c,
  error: a,
  size: d = "md",
  disabled: y = !1,
  required: p = !1,
  id: m,
  name: u,
  className: h = ""
}, _) => {
  const v = J(), f = m || `chiti-select-${v}`, N = `${f}-label`, b = `${f}-listbox`, w = `${f}-helper`, [g, $] = D(!1), [L, z] = D(s || ""), [C, T] = D(-1), k = U(null), S = U(null), H = n !== void 0 ? n : L, O = t.find((x) => x.value === H);
  V(() => {
    function x(j) {
      k.current && !k.current.contains(j.target) && $(!1);
    }
    return g && document.addEventListener("mousedown", x), () => {
      document.removeEventListener("mousedown", x);
    };
  }, [g]), V(() => {
    if (g) {
      const x = t.findIndex((j) => j.value === H);
      T(x >= 0 ? x : 0);
    }
  }, [g, H, t]);
  const ue = (x) => {
    x.disabled || y || (n === void 0 && z(x.value), o == null || o(x.value), $(!1));
  }, I = (x) => {
    if (!y) {
      if (!g) {
        (x.key === "ArrowDown" || x.key === "ArrowUp" || x.key === "Enter" || x.key === " ") && (x.preventDefault(), $(!0));
        return;
      }
      if (x.key === "Escape" || x.key === "Tab") {
        $(!1);
        return;
      }
      if (x.key === "ArrowDown") {
        x.preventDefault();
        let j = C + 1;
        for (; j < t.length && t[j].disabled; )
          j++;
        j < t.length && T(j);
      } else if (x.key === "ArrowUp") {
        x.preventDefault();
        let j = C - 1;
        for (; j >= 0 && t[j].disabled; )
          j--;
        j >= 0 && T(j);
      } else (x.key === "Enter" || x.key === " ") && (x.preventDefault(), C >= 0 && C < t.length && ue(t[C]));
    }
  }, F = E[`size_${d}`], K = E[`label_${d}`];
  return /* @__PURE__ */ l("div", { ref: k, className: `${E.container} ${h}`.trim(), children: [
    u && /* @__PURE__ */ e(
      "input",
      {
        type: "hidden",
        name: u,
        value: H
      }
    ),
    r && /* @__PURE__ */ l("div", { className: E.labelRow, children: [
      /* @__PURE__ */ e("label", { id: N, htmlFor: f, className: `${E.label} ${K}`, children: r }),
      p && /* @__PURE__ */ e("span", { className: E.requiredIndicator, "aria-hidden": "true", children: "*" })
    ] }),
    /* @__PURE__ */ l(
      "button",
      {
        ref: _,
        id: f,
        type: "button",
        role: "combobox",
        "aria-haspopup": "listbox",
        "aria-expanded": g,
        "aria-controls": b,
        "aria-labelledby": r ? N : void 0,
        "aria-describedby": a || c ? w : void 0,
        "aria-invalid": !!a,
        disabled: y,
        onClick: () => !y && $((x) => !x),
        onKeyDown: I,
        className: `${E.trigger} ${F} ${g ? E.trigger_open : ""} ${a ? E.trigger_error : ""}`.trim(),
        children: [
          /* @__PURE__ */ e("span", { className: E.valueContainer, children: O ? /* @__PURE__ */ l(ve, { children: [
            O.icon && /* @__PURE__ */ e("span", { "aria-hidden": "true", children: O.icon }),
            /* @__PURE__ */ e("span", { children: O.label })
          ] }) : /* @__PURE__ */ e("span", { className: E.placeholder, children: i }) }),
          /* @__PURE__ */ e("span", { className: `${E.chevron} ${g ? E.chevron_rotated : ""}`, "aria-hidden": "true", children: /* @__PURE__ */ e("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ e("polyline", { points: "6 9 12 15 18 9" }) }) })
        ]
      }
    ),
    g && /* @__PURE__ */ e(
      "ul",
      {
        ref: S,
        id: b,
        role: "listbox",
        "aria-labelledby": r ? N : f,
        tabIndex: -1,
        className: E.dropdown,
        children: t.map((x, j) => {
          const me = x.value === H, ye = j === C, be = `${f}-opt-${x.value}`;
          return /* @__PURE__ */ l(
            "li",
            {
              id: be,
              role: "option",
              "aria-selected": me,
              "aria-disabled": x.disabled,
              onClick: () => ue(x),
              onMouseEnter: () => !x.disabled && T(j),
              className: `${E.option} ${me ? E.option_selected : ""} ${ye ? E.option_focused : ""} ${x.disabled ? E.option_disabled : ""}`.trim(),
              children: [
                /* @__PURE__ */ l("span", { className: E.optionContent, children: [
                  x.icon && /* @__PURE__ */ e("span", { "aria-hidden": "true", children: x.icon }),
                  /* @__PURE__ */ e("span", { children: x.label })
                ] }),
                me && /* @__PURE__ */ e("span", { className: E.checkIcon, "aria-hidden": "true", children: /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ e("polyline", { points: "20 6 9 17 4 12" }) }) })
              ]
            },
            x.value
          );
        })
      }
    ),
    a ? /* @__PURE__ */ l("p", { id: w, role: "alert", className: E.errorMessage, children: [
      /* @__PURE__ */ e("span", { "aria-hidden": "true", children: "⚠" }),
      " ",
      a
    ] }) : c ? /* @__PURE__ */ e("p", { id: w, className: E.helperText, children: c }) : null
  ] });
});
Fo.displayName = "ChitiSelect";
const Go = "_toastViewport_af80y_6", Ho = "_position_top_right_af80y_19", qo = "_position_bottom_right_af80y_24", Wo = "_position_top_left_af80y_29", Vo = "_position_bottom_left_af80y_34", Oo = "_position_top_center_af80y_39", Ko = "_position_bottom_center_af80y_45", Po = "_toast_af80y_6", Yo = "_toastSlideIn_af80y_1", Uo = "_toast_exiting_af80y_70", Jo = "_toastSlideOut_af80y_1", Xo = "_variant_default_af80y_97", Zo = "_variant_success_af80y_101", Qo = "_variant_warning_af80y_105", es = "_variant_error_af80y_109", ts = "_variant_info_af80y_113", ns = "_iconContainer_af80y_118", os = "_icon_default_af80y_126", ss = "_icon_success_af80y_130", is = "_icon_warning_af80y_134", rs = "_icon_error_af80y_138", as = "_icon_info_af80y_142", cs = "_content_af80y_147", ls = "_title_af80y_155", ds = "_description_af80y_163", _s = "_dismissButton_af80y_172", te = {
  toastViewport: Go,
  position_top_right: Ho,
  position_bottom_right: qo,
  position_top_left: Wo,
  position_bottom_left: Vo,
  position_top_center: Oo,
  position_bottom_center: Ko,
  toast: Po,
  toastSlideIn: Yo,
  toast_exiting: Uo,
  toastSlideOut: Jo,
  variant_default: Xo,
  variant_success: Zo,
  variant_warning: Qo,
  variant_error: es,
  variant_info: ts,
  iconContainer: ns,
  icon_default: os,
  icon_success: ss,
  icon_warning: is,
  icon_error: rs,
  icon_info: as,
  content: cs,
  title: ls,
  description: ds,
  dismissButton: _s
}, Re = xe(null);
function us() {
  const t = ze(Re);
  if (!t)
    throw new Error("useToast must be used within a <ToastProvider>");
  return t;
}
const ps = {
  default: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "16", x2: "12", y2: "12" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "8", x2: "12.01", y2: "8" })
  ] }),
  success: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ e("path", { d: "M22 11.08V12a10 10 0 1 1-5.93-9.14" }),
    /* @__PURE__ */ e("polyline", { points: "22 4 12 14.01 9 11.01" })
  ] }),
  warning: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ e("path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "9", x2: "12", y2: "13" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "17", x2: "12.01", y2: "17" })
  ] }),
  error: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ e("line", { x1: "15", y1: "9", x2: "9", y2: "15" }),
    /* @__PURE__ */ e("line", { x1: "9", y1: "9", x2: "15", y2: "15" })
  ] }),
  info: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ e("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "16", x2: "12", y2: "12" }),
    /* @__PURE__ */ e("line", { x1: "12", y1: "8", x2: "12.01", y2: "8" })
  ] })
}, ms = ({ item: t, onDismiss: n }) => {
  const { id: s, title: o, description: i, variant: r = "default", duration: c = 4e3, icon: a } = t, [d, y] = D(!1), p = U(null), m = ee(() => {
    c > 0 && (p.current = setTimeout(() => {
      y(!0);
    }, c));
  }, [c]), u = ee(() => {
    p.current && (clearTimeout(p.current), p.current = null);
  }, []);
  V(() => (m(), u), [m, u]);
  const h = () => {
    d && n(s);
  }, _ = () => {
    u(), y(!0);
  }, v = r === "error", f = te[`variant_${r}`], N = te[`icon_${r}`];
  return /* @__PURE__ */ l(
    "div",
    {
      role: v ? "alert" : "status",
      "aria-live": v ? "assertive" : "polite",
      onMouseEnter: u,
      onMouseLeave: m,
      onAnimationEnd: h,
      className: `${te.toast} ${f} ${d ? te.toast_exiting : ""}`.trim(),
      children: [
        /* @__PURE__ */ e("div", { className: `${te.iconContainer} ${N}`, children: a || ps[r] }),
        /* @__PURE__ */ l("div", { className: te.content, children: [
          /* @__PURE__ */ e("h5", { className: te.title, children: o }),
          i && /* @__PURE__ */ e("p", { className: te.description, children: i })
        ] }),
        /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            "aria-label": "Dismiss notification",
            onClick: _,
            className: te.dismissButton,
            children: /* @__PURE__ */ l("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [
              /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
              /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
            ] })
          }
        )
      ]
    }
  );
}, hs = ({
  children: t,
  position: n = "top_right"
}) => {
  const [s, o] = D([]), [i, r] = D(!1);
  V(() => {
    r(!0);
  }, []);
  const c = ee((_) => {
    o((v) => v.filter((f) => f.id !== _));
  }, []), a = ee((_) => {
    const v = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, f = { ..._, id: v };
    return o((N) => [...N, f]), v;
  }, []), d = ee((_, v) => a({ title: _, description: v, variant: "success" }), [a]), y = ee((_, v) => a({ title: _, description: v, variant: "error" }), [a]), p = ee((_, v) => a({ title: _, description: v, variant: "warning" }), [a]), m = ee((_, v) => a({ title: _, description: v, variant: "info" }), [a]), u = te[`position_${n}`], h = /* @__PURE__ */ e("div", { className: `${te.toastViewport} ${u}`, "aria-label": "Notifications", role: "region", children: s.map((_) => /* @__PURE__ */ e(ms, { item: _, onDismiss: c }, _.id)) });
  return /* @__PURE__ */ l(Re.Provider, { value: { toast: a, dismiss: c, success: d, error: y, warning: p, info: m }, children: [
    t,
    i && typeof document < "u" ? fe(h, document.body) : null
  ] });
}, Lc = {
  Provider: hs,
  useToast: us
}, ys = "_tooltipContainer_1jp1f_6", vs = "_tooltip_1jp1f_6", fs = "_tooltipFadeIn_1jp1f_1", bs = "_placement_top_1jp1f_41", gs = "_placement_bottom_1jp1f_59", $s = "_placement_left_1jp1f_77", ks = "_placement_right_1jp1f_95", $e = {
  tooltipContainer: ys,
  tooltip: vs,
  tooltipFadeIn: fs,
  placement_top: bs,
  placement_bottom: gs,
  placement_left: $s,
  placement_right: ks
}, Ns = B(({
  content: t,
  children: n,
  placement: s = "top",
  delay: o = 150,
  disabled: i = !1,
  id: r,
  className: c = ""
}, a) => {
  const d = J(), y = r || `chiti-tooltip-${d}`, [p, m] = D(!1), u = U(null), h = () => {
    i || !t || (u.current && clearTimeout(u.current), u.current = setTimeout(() => {
      m(!0);
    }, o));
  }, _ = () => {
    u.current && clearTimeout(u.current), m(!1);
  };
  V(() => {
    const N = (b) => {
      b.key === "Escape" && p && _();
    };
    return p && document.addEventListener("keydown", N), () => {
      document.removeEventListener("keydown", N);
    };
  }, [p]), V(() => () => {
    u.current && clearTimeout(u.current);
  }, []);
  const v = $e[`placement_${s}`];
  let f = n;
  if (Ie(n)) {
    const N = n, b = N.props || {};
    f = Te(N, {
      "aria-describedby": p ? y : b["aria-describedby"],
      onMouseEnter: (w) => {
        var g;
        (g = b.onMouseEnter) == null || g.call(b, w), h();
      },
      onMouseLeave: (w) => {
        var g;
        (g = b.onMouseLeave) == null || g.call(b, w), _();
      },
      onFocus: (w) => {
        var g;
        (g = b.onFocus) == null || g.call(b, w), h();
      },
      onBlur: (w) => {
        var g;
        (g = b.onBlur) == null || g.call(b, w), _();
      }
    });
  }
  return /* @__PURE__ */ l(
    "div",
    {
      ref: a,
      className: `${$e.tooltipContainer} ${c}`.trim(),
      children: [
        f,
        p && /* @__PURE__ */ e(
          "div",
          {
            id: y,
            role: "tooltip",
            className: `${$e.tooltip} ${v}`,
            children: t
          }
        )
      ]
    }
  );
});
Ns.displayName = "ChitiTooltip";
const ws = "_tableWrapper_1z02m_6", Cs = "_table_1z02m_6", xs = "_thead_1z02m_24", zs = "_stickyHeader_1z02m_29", Is = "_th_1z02m_24", Ts = "_th_sortable_1z02m_45", Bs = "_sortContent_1z02m_55", Ls = "_sortIcon_1z02m_61", Ds = "_sortIcon_active_1z02m_67", Ss = "_tbody_1z02m_72", Es = "_tr_1z02m_76", Ms = "_tr_hoverable_1z02m_85", js = "_striped_1z02m_89", As = "_td_1z02m_98", Rs = "_align_left_1z02m_105", Fs = "_align_center_1z02m_109", Gs = "_align_right_1z02m_113", Hs = "_emptyState_1z02m_118", W = {
  tableWrapper: ws,
  table: Cs,
  thead: xs,
  stickyHeader: zs,
  th: Is,
  th_sortable: Ts,
  sortContent: Bs,
  sortIcon: Ls,
  sortIcon_active: Ds,
  tbody: Ss,
  tr: Es,
  tr_hoverable: Ms,
  striped: js,
  td: As,
  align_left: Rs,
  align_center: Fs,
  align_right: Gs,
  emptyState: Hs
}, Fe = B(({
  striped: t = !1,
  hoverable: n = !0,
  stickyHeader: s = !1,
  className: o = "",
  wrapperClassName: i = "",
  children: r,
  ...c
}, a) => /* @__PURE__ */ e(
  "div",
  {
    className: `${W.tableWrapper} ${s ? W.stickyHeader : ""} ${i}`.trim(),
    children: /* @__PURE__ */ e(
      "table",
      {
        ref: a,
        className: `${W.table} ${t ? W.striped : ""} ${o}`.trim(),
        ...c,
        children: r
      }
    )
  }
));
Fe.displayName = "ChitiTable";
const Ge = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("thead", { ref: o, className: `${W.thead} ${t}`.trim(), ...s, children: n }));
Ge.displayName = "ChitiTableHeader";
const He = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("tbody", { ref: o, className: `${W.tbody} ${t}`.trim(), ...s, children: n }));
He.displayName = "ChitiTableBody";
const qe = B(({
  hoverable: t = !0,
  className: n = "",
  children: s,
  ...o
}, i) => /* @__PURE__ */ e(
  "tr",
  {
    ref: i,
    className: `${W.tr} ${t ? W.tr_hoverable : ""} ${n}`.trim(),
    ...o,
    children: s
  }
));
qe.displayName = "ChitiTableRow";
const We = B(({
  align: t = "left",
  sortable: n = !1,
  sortDirection: s = null,
  onSort: o,
  className: i = "",
  children: r,
  ...c
}, a) => {
  const d = W[`align_${t}`];
  return /* @__PURE__ */ e(
    "th",
    {
      ref: a,
      "aria-sort": n ? s === "asc" ? "ascending" : s === "desc" ? "descending" : "none" : void 0,
      className: `${W.th} ${d} ${n ? W.th_sortable : ""} ${i}`.trim(),
      ...c,
      children: n ? /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          onClick: o,
          className: W.sortContent,
          style: { background: "transparent", border: 0, color: "inherit", font: "inherit", textTransform: "inherit", letterSpacing: "inherit", cursor: "pointer", padding: 0 },
          children: [
            /* @__PURE__ */ e("span", { children: r }),
            /* @__PURE__ */ e(
              "span",
              {
                className: `${W.sortIcon} ${s ? W.sortIcon_active : ""}`,
                "aria-hidden": "true",
                children: s === "asc" ? /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", children: /* @__PURE__ */ e("polyline", { points: "18 15 12 9 6 15" }) }) : s === "desc" ? /* @__PURE__ */ e("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", children: /* @__PURE__ */ e("polyline", { points: "6 9 12 15 18 9" }) }) : /* @__PURE__ */ l("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
                  /* @__PURE__ */ e("path", { d: "m7 15 5 5 5-5" }),
                  /* @__PURE__ */ e("path", { d: "m7 9 5-5 5 5" })
                ] })
              }
            )
          ]
        }
      ) : r
    }
  );
});
We.displayName = "ChitiTableHead";
const Ve = B(({
  align: t = "left",
  className: n = "",
  children: s,
  ...o
}, i) => {
  const r = W[`align_${t}`];
  return /* @__PURE__ */ e("td", { ref: i, className: `${W.td} ${r} ${n}`.trim(), ...o, children: s });
});
Ve.displayName = "ChitiTableCell";
const Dc = Object.assign(Fe, {
  Header: Ge,
  Body: He,
  Row: qe,
  Head: We,
  Cell: Ve
}), qs = "_backdrop_1vlcb_6", Ws = "_backdropFadeIn_1vlcb_1", Vs = "_backdrop_closing_1vlcb_18", Os = "_backdropFadeOut_1vlcb_1", Ks = "_align_bottom_1vlcb_33", Ps = "_align_right_1vlcb_38", Ys = "_align_left_1vlcb_43", Us = "_align_top_1vlcb_48", Js = "_drawer_1vlcb_54", Xs = "_placement_bottom_1vlcb_68", Zs = "_slideUp_1vlcb_1", Qs = "_closing_1vlcb_78", ei = "_slideDown_1vlcb_1", ti = "_placement_right_1vlcb_82", ni = "_slideLeft_1vlcb_1", oi = "_slideRight_1vlcb_1", si = "_placement_left_1vlcb_94", ii = "_slideRightEnter_1vlcb_1", ri = "_slideLeftExit_1vlcb_1", ai = "_dragHandleContainer_1vlcb_137", ci = "_dragHandle_1vlcb_137", li = "_header_1vlcb_161", di = "_titleGroup_1vlcb_169", _i = "_title_1vlcb_169", ui = "_description_1vlcb_182", pi = "_closeButton_1vlcb_188", mi = "_body_1vlcb_212", hi = "_footer_1vlcb_219", P = {
  backdrop: qs,
  backdropFadeIn: Ws,
  backdrop_closing: Vs,
  backdropFadeOut: Os,
  align_bottom: Ks,
  align_right: Ps,
  align_left: Ys,
  align_top: Us,
  drawer: Js,
  placement_bottom: Xs,
  slideUp: Zs,
  closing: Qs,
  slideDown: ei,
  placement_right: ti,
  slideLeft: ni,
  slideRight: oi,
  placement_left: si,
  slideRightEnter: ii,
  slideLeftExit: ri,
  dragHandleContainer: ai,
  dragHandle: ci,
  header: li,
  titleGroup: di,
  title: _i,
  description: ui,
  closeButton: pi,
  body: mi,
  footer: hi
}, Oe = B(({
  open: t,
  onClose: n,
  placement: s = "bottom",
  showHandle: o = !0,
  preventCloseOnBackdropClick: i = !1,
  children: r,
  className: c = "",
  id: a
}, d) => {
  const y = J(), p = a || `chiti-drawer-${y}`, [m, u] = D(!1), [h, _] = D(!1), v = U(null);
  V(() => {
    u(!0);
  }, []), V(() => {
    const $ = (L) => {
      L.key === "Escape" && t && !h && f();
    };
    return t && (document.addEventListener("keydown", $), document.body.style.overflow = "hidden"), () => {
      document.removeEventListener("keydown", $), document.body.style.overflow = "";
    };
  }, [t, h]);
  const f = () => {
    _(!0), setTimeout(() => {
      _(!1), n();
    }, 200);
  }, N = ($) => {
    $.target === $.currentTarget && !i && f();
  };
  if (!m || !t && !h) return null;
  const b = P[`align_${s}`], w = P[`placement_${s}`], g = /* @__PURE__ */ e(
    "div",
    {
      className: `${P.backdrop} ${b} ${h ? P.backdrop_closing : ""}`,
      onClick: N,
      role: "presentation",
      children: /* @__PURE__ */ l(
        "div",
        {
          ref: d || v,
          id: p,
          role: "dialog",
          "aria-modal": "true",
          tabIndex: -1,
          className: `${P.drawer} ${w} ${h ? P.closing : ""} ${c}`.trim(),
          children: [
            s === "bottom" && o && /* @__PURE__ */ e("div", { className: P.dragHandleContainer, "aria-hidden": "true", children: /* @__PURE__ */ e("div", { className: P.dragHandle }) }),
            r
          ]
        }
      )
    }
  );
  return typeof document < "u" ? fe(g, document.body) : null;
});
Oe.displayName = "ChitiDrawer";
const Ke = B(({
  onClose: t,
  showClose: n = !0,
  className: s = "",
  children: o,
  ...i
}, r) => /* @__PURE__ */ l("div", { ref: r, className: `${P.header} ${s}`.trim(), ...i, children: [
  /* @__PURE__ */ e("div", { className: P.titleGroup, children: o }),
  n && t && /* @__PURE__ */ e(
    "button",
    {
      type: "button",
      "aria-label": "Close drawer",
      onClick: t,
      className: P.closeButton,
      children: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
        /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
        /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
      ] })
    }
  )
] }));
Ke.displayName = "ChitiDrawerHeader";
const Pe = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("h3", { ref: o, className: `${P.title} ${t}`.trim(), ...s, children: n }));
Pe.displayName = "ChitiDrawerTitle";
const Ye = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("p", { ref: o, className: `${P.description} ${t}`.trim(), ...s, children: n }));
Ye.displayName = "ChitiDrawerDescription";
const Ue = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("div", { ref: o, className: `${P.body} ${t}`.trim(), ...s, children: n }));
Ue.displayName = "ChitiDrawerBody";
const Je = B(({
  className: t = "",
  children: n,
  ...s
}, o) => /* @__PURE__ */ e("div", { ref: o, className: `${P.footer} ${t}`.trim(), ...s, children: n }));
Je.displayName = "ChitiDrawerFooter";
const Sc = Object.assign(Oe, {
  Header: Ke,
  Title: Pe,
  Description: Ye,
  Body: Ue,
  Footer: Je
}), yi = "_container_upn4o_6", vi = "_size_sm_upn4o_30", fi = "_size_md_upn4o_35", bi = "_size_lg_upn4o_40", gi = "_searchIcon_upn4o_45", $i = "_input_upn4o_54", ki = "_actionsGroup_upn4o_78", Ni = "_clearButton_upn4o_86", wi = "_voiceButton_upn4o_104", Ci = "_shortcutBadge_upn4o_121", xi = "_loadingSpinner_upn4o_133", zi = "_spin_upn4o_1", ie = {
  container: yi,
  size_sm: vi,
  size_md: fi,
  size_lg: bi,
  searchIcon: gi,
  input: $i,
  actionsGroup: ki,
  clearButton: Ni,
  voiceButton: wi,
  shortcutBadge: Ci,
  loadingSpinner: xi,
  spin: zi
}, Ii = B(({
  size: t = "md",
  loading: n = !1,
  shortcut: s,
  value: o,
  defaultValue: i,
  onChange: r,
  onClear: c,
  onVoiceClick: a,
  placeholder: d = "Search anything...",
  containerClassName: y = "",
  className: p = "",
  ...m
}, u) => {
  const [h, _] = D(i ? String(i) : ""), v = U(null), f = o !== void 0 ? String(o) : h, N = f.length > 0, b = (z) => {
    v.current = z, typeof u == "function" ? u(z) : u && (u.current = z);
  }, w = (z) => {
    o === void 0 && _(z.target.value), r == null || r(z);
  }, g = () => {
    o === void 0 && _(""), c == null || c(), v.current && v.current.focus();
  }, $ = (z) => {
    var C;
    z.key === "Escape" && N && (z.preventDefault(), g()), (C = m.onKeyDown) == null || C.call(m, z);
  }, L = ie[`size_${t}`];
  return /* @__PURE__ */ l("div", { className: `${ie.container} ${L} ${y}`.trim(), children: [
    /* @__PURE__ */ e("span", { className: ie.searchIcon, "aria-hidden": "true", children: /* @__PURE__ */ l("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [
      /* @__PURE__ */ e("circle", { cx: "11", cy: "11", r: "8" }),
      /* @__PURE__ */ e("line", { x1: "21", y1: "21", x2: "16.65", y2: "16.65" })
    ] }) }),
    /* @__PURE__ */ e(
      "input",
      {
        ref: b,
        type: "search",
        role: "searchbox",
        value: f,
        onChange: w,
        onKeyDown: $,
        placeholder: d,
        className: `${ie.input} ${p}`.trim(),
        ...m
      }
    ),
    /* @__PURE__ */ l("div", { className: ie.actionsGroup, children: [
      n && /* @__PURE__ */ e("div", { className: ie.loadingSpinner, "aria-label": "Searching..." }),
      N && /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          "aria-label": "Clear search query",
          onClick: g,
          className: ie.clearButton,
          children: /* @__PURE__ */ l("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: [
            /* @__PURE__ */ e("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
            /* @__PURE__ */ e("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
          ] })
        }
      ),
      a && /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          "aria-label": "Voice search",
          onClick: a,
          className: ie.voiceButton,
          children: /* @__PURE__ */ l("svg", { width: "15", height: "15", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
            /* @__PURE__ */ e("path", { d: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" }),
            /* @__PURE__ */ e("path", { d: "M19 10v2a7 7 0 0 1-14 0v-2" }),
            /* @__PURE__ */ e("line", { x1: "12", y1: "19", x2: "12", y2: "22" })
          ] })
        }
      ),
      s && !N && /* @__PURE__ */ e("kbd", { className: ie.shortcutBadge, "aria-hidden": "true", children: s })
    ] })
  ] });
});
Ii.displayName = "ChitiSearchBar";
const Ti = "_container_1t82m_6", Bi = "_starsGroup_1t82m_13", Li = "_starButton_1t82m_19", Di = "_starIcon_1t82m_45", Si = "_starFilled_1t82m_49", Ei = "_starEmpty_1t82m_54", Mi = "_size_sm_1t82m_60", ji = "_size_md_1t82m_65", Ai = "_size_lg_1t82m_70", Ri = "_scoreLabel_1t82m_75", Fi = "_countLabel_1t82m_81", re = {
  container: Ti,
  starsGroup: Bi,
  starButton: Li,
  starIcon: Di,
  starFilled: Si,
  starEmpty: Ei,
  size_sm: Mi,
  size_md: ji,
  size_lg: Ai,
  scoreLabel: Ri,
  countLabel: Fi
}, Gi = B(({
  value: t,
  defaultValue: n = 0,
  max: s = 5,
  size: o = "md",
  readOnly: i = !1,
  disabled: r = !1,
  showScore: c = !1,
  reviewsCount: a,
  onChange: d,
  className: y = "",
  name: p
}, m) => {
  const [u, h] = D(n), [_, v] = D(null), f = t !== void 0 ? t : u, N = _ !== null ? _ : f, b = ($) => {
    i || r || (t === void 0 && h($), d == null || d($));
  }, w = ($, L) => {
    if (!(i || r)) {
      if ($.key === "ArrowRight" || $.key === "ArrowUp") {
        $.preventDefault();
        const z = Math.min(L + 1, s);
        b(z);
      } else if ($.key === "ArrowLeft" || $.key === "ArrowDown") {
        $.preventDefault();
        const z = Math.max(L - 1, 1);
        b(z);
      }
    }
  }, g = re[`size_${o}`];
  return /* @__PURE__ */ l(
    "div",
    {
      ref: m,
      role: i ? "img" : "radiogroup",
      "aria-label": i ? `Rating: ${f} out of ${s} stars` : "Rating",
      className: `${re.container} ${g} ${y}`.trim(),
      children: [
        p && /* @__PURE__ */ e("input", { type: "hidden", name: p, value: f }),
        /* @__PURE__ */ e("div", { className: re.starsGroup, children: Array.from({ length: s }, ($, L) => {
          const z = L + 1, C = N >= z, T = !i && !r;
          return /* @__PURE__ */ e(
            "button",
            {
              type: "button",
              role: i ? void 0 : "radio",
              "aria-checked": i ? void 0 : f === z,
              "aria-label": `${z} star${z === 1 ? "" : "s"}`,
              disabled: !T,
              tabIndex: T && (f === z || f === 0 && z === 1) ? 0 : -1,
              onClick: () => b(z),
              onMouseEnter: () => T && v(z),
              onMouseLeave: () => T && v(null),
              onKeyDown: (k) => w(k, z),
              className: re.starButton,
              children: /* @__PURE__ */ e(
                "svg",
                {
                  className: `${re.starIcon} ${C ? re.starFilled : re.starEmpty}`,
                  viewBox: "0 0 24 24",
                  stroke: "currentColor",
                  strokeWidth: "1.5",
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  children: /* @__PURE__ */ e("polygon", { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" })
                }
              )
            },
            z
          );
        }) }),
        c && /* @__PURE__ */ e("span", { className: re.scoreLabel, children: f.toFixed(1) }),
        a !== void 0 && /* @__PURE__ */ l("span", { className: re.countLabel, children: [
          "(",
          a.toLocaleString(),
          ")"
        ] })
      ]
    }
  );
});
Gi.displayName = "ChitiRating";
const Hi = "_stepper_yak7v_6", qi = "_orientation_horizontal_yak7v_13", Wi = "_orientation_vertical_yak7v_19", Vi = "_step_yak7v_6", Oi = "_bubble_yak7v_44", Ki = "_status_completed_yak7v_59", Pi = "_status_current_yak7v_65", Yi = "_status_pending_yak7v_72", Ui = "_status_error_yak7v_78", Ji = "_line_yak7v_85", Xi = "_line_completed_yak7v_106", Zi = "_content_yak7v_111", Qi = "_title_yak7v_122", er = "_description_yak7v_133", Y = {
  stepper: Hi,
  orientation_horizontal: qi,
  orientation_vertical: Wi,
  step: Vi,
  bubble: Oi,
  status_completed: Ki,
  status_current: Pi,
  status_pending: Yi,
  status_error: Ui,
  line: Ji,
  line_completed: Xi,
  content: Zi,
  title: Qi,
  description: er
}, tr = B(({
  steps: t = [],
  currentStep: n = 0,
  orientation: s = "horizontal",
  onStepClick: o,
  className: i = ""
}, r) => {
  const c = Y[`orientation_${s}`];
  return /* @__PURE__ */ e(
    "div",
    {
      ref: r,
      role: "list",
      "aria-label": "Progress Stepper",
      className: `${Y.stepper} ${c} ${i}`.trim(),
      children: t.map((a, d) => {
        let y = "pending";
        d < n ? y = "completed" : d === n && (y = "current");
        const p = d === t.length - 1, m = d < n, u = Y[`status_${y}`];
        return /* @__PURE__ */ l(
          "div",
          {
            role: "listitem",
            "aria-current": !o && y === "current" ? "step" : void 0,
            className: `${Y.step} ${u}`,
            children: [
              !p && /* @__PURE__ */ e(
                "div",
                {
                  className: `${Y.line} ${m ? Y.line_completed : ""}`,
                  "aria-hidden": "true"
                }
              ),
              o ? /* @__PURE__ */ l(
                "button",
                {
                  type: "button",
                  "aria-current": y === "current" ? "step" : void 0,
                  onClick: () => o(d),
                  style: { background: "transparent", border: 0, padding: 0, cursor: "pointer", display: "flex", flexDirection: "inherit", alignItems: "inherit", gap: "inherit", textAlign: "inherit" },
                  children: [
                    /* @__PURE__ */ e("div", { className: Y.bubble, "aria-hidden": "true", children: y === "completed" ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ e("polyline", { points: "20 6 9 17 4 12" }) }) : a.icon ? a.icon : d + 1 }),
                    /* @__PURE__ */ l("div", { className: Y.content, children: [
                      /* @__PURE__ */ e("span", { className: Y.title, children: a.title }),
                      a.description && /* @__PURE__ */ e("span", { className: Y.description, children: a.description })
                    ] })
                  ]
                }
              ) : /* @__PURE__ */ l(ve, { children: [
                /* @__PURE__ */ e("div", { className: Y.bubble, "aria-hidden": "true", children: y === "completed" ? /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ e("polyline", { points: "20 6 9 17 4 12" }) }) : a.icon ? a.icon : d + 1 }),
                /* @__PURE__ */ l("div", { className: Y.content, children: [
                  /* @__PURE__ */ e("span", { className: Y.title, children: a.title }),
                  a.description && /* @__PURE__ */ e("span", { className: Y.description, children: a.description })
                ] })
              ] })
            ]
          },
          d
        );
      })
    }
  );
});
tr.displayName = "ChitiStepper";
const nr = "_avatar_1841d_6", or = "_shape_circle_1841d_23", sr = "_shape_square_1841d_27", ir = "_size_xs_1841d_32", rr = "_size_sm_1841d_38", ar = "_size_md_1841d_44", cr = "_size_lg_1841d_50", lr = "_size_xl_1841d_56", dr = "_image_1841d_63", _r = "_initials_1841d_70", ur = "_statusDot_1841d_79", pr = "_status_online_1841d_113", mr = "_status_offline_1841d_117", hr = "_status_busy_1841d_121", yr = "_status_away_1841d_125", vr = "_group_1841d_130", fr = "_overflowBadge_1841d_151", Q = {
  avatar: nr,
  shape_circle: or,
  shape_square: sr,
  size_xs: ir,
  size_sm: rr,
  size_md: ar,
  size_lg: cr,
  size_xl: lr,
  image: dr,
  initials: _r,
  statusDot: ur,
  status_online: pr,
  status_offline: mr,
  status_busy: hr,
  status_away: yr,
  group: vr,
  overflowBadge: fr
};
function br(t) {
  if (!t) return "";
  const n = t.trim().split(/\s+/);
  return n.length === 1 ? n[0].substring(0, 2).toUpperCase() : (n[0][0] + n[n.length - 1][0]).toUpperCase();
}
const Xe = B(({
  src: t,
  alt: n,
  name: s,
  size: o = "md",
  shape: i = "circle",
  status: r,
  color: c,
  className: a = "",
  style: d,
  ...y
}, p) => {
  const [m, u] = D(!1), h = br(s), _ = !!t && !m, v = Q[`size_${o}`], f = Q[`shape_${i}`], N = r ? Q[`status_${r}`] : "", b = {
    ...d,
    background: !_ && c ? c : void 0
  };
  return /* @__PURE__ */ l(
    "div",
    {
      ref: p,
      role: "img",
      "aria-label": n || s || "User avatar",
      style: b,
      className: `${Q.avatar} ${v} ${f} ${a}`.trim(),
      ...y,
      children: [
        _ ? /* @__PURE__ */ e(
          "img",
          {
            src: t,
            alt: n || s || "Avatar",
            onError: () => u(!0),
            className: Q.image
          }
        ) : /* @__PURE__ */ e("span", { className: Q.initials, "aria-hidden": "true", children: h || "?" }),
        r && /* @__PURE__ */ e(
          "span",
          {
            className: `${Q.statusDot} ${N}`,
            "aria-label": `Status: ${r}`
          }
        )
      ]
    }
  );
});
Xe.displayName = "ChitiAvatar";
const Ze = B(({
  max: t = 4,
  size: n = "md",
  children: s,
  className: o = "",
  ...i
}, r) => {
  const c = et.toArray(s).filter(Ie), a = c.length, d = c.slice(0, t), y = a - t, p = Q[`size_${n}`];
  return /* @__PURE__ */ l(
    "div",
    {
      ref: r,
      role: "group",
      "aria-label": `Group of ${a} users`,
      className: `${Q.group} ${p} ${o}`.trim(),
      ...i,
      children: [
        d.map(
          (m, u) => Te(m, {
            size: n,
            key: u
          })
        ),
        y > 0 && /* @__PURE__ */ l(
          "div",
          {
            role: "img",
            "aria-label": `${y} more users`,
            className: `${Q.avatar} ${p} ${Q.shape_circle} ${Q.overflowBadge}`,
            children: [
              "+",
              y
            ]
          }
        )
      ]
    }
  );
});
Ze.displayName = "ChitiAvatarGroup";
const Ec = Object.assign(Xe, {
  Group: Ze
}), gr = "_backdrop_t8tyy_6", $r = "_palette_t8tyy_28", kr = "_searchRow_t8tyy_56", Nr = "_searchIcon_t8tyy_64", wr = "_input_t8tyy_72", Cr = "_escBadge_t8tyy_86", xr = "_resultsList_t8tyy_99", zr = "_groupLabel_t8tyy_107", Ir = "_item_t8tyy_118", Tr = "_item_active_t8tyy_131", Br = "_itemLeft_t8tyy_137", Lr = "_itemIcon_t8tyy_143", Dr = "_itemShortcut_t8tyy_154", Sr = "_empty_t8tyy_165", Er = "_footer_t8tyy_173", Mr = "_footerTips_t8tyy_184", jr = "_keyHint_t8tyy_190", A = {
  backdrop: gr,
  palette: $r,
  searchRow: kr,
  searchIcon: Nr,
  input: wr,
  escBadge: Cr,
  resultsList: xr,
  groupLabel: zr,
  item: Ir,
  item_active: Tr,
  itemLeft: Br,
  itemIcon: Lr,
  itemShortcut: Dr,
  empty: Sr,
  footer: Er,
  footerTips: Mr,
  keyHint: jr
}, Ar = B(({
  open: t,
  onClose: n,
  items: s = [],
  placeholder: o = "Type a command or search...",
  emptyText: i = "No results found.",
  className: r = "",
  id: c
}, a) => {
  const d = J(), y = c || `chiti-command-${d}`, [p, m] = D(""), [u, h] = D(0), [_, v] = D(!1), f = U(null);
  V(() => {
    v(!0);
  }, []);
  const N = s.filter((C) => {
    const T = p.toLowerCase().trim();
    return T ? C.label.toLowerCase().includes(T) || C.group && C.group.toLowerCase().includes(T) : !0;
  }), b = [];
  N.forEach((C) => {
    const T = C.group || "General";
    let k = b.find((S) => S.group === T);
    k || (k = { group: T, items: [] }, b.push(k)), k.items.push(C);
  });
  const w = b.flatMap((C) => C.items);
  V(() => {
    t && (m(""), h(0), setTimeout(() => {
      var C;
      (C = f.current) == null || C.focus();
    }, 50));
  }, [t]), V(() => {
    u >= w.length && h(Math.max(0, w.length - 1));
  }, [w.length, u]);
  const g = (C) => {
    var T;
    if (C.key === "Escape")
      C.preventDefault(), n();
    else if (C.key === "ArrowDown")
      C.preventDefault(), h((k) => (k + 1) % (w.length || 1));
    else if (C.key === "ArrowUp")
      C.preventDefault(), h((k) => (k - 1 + w.length) % (w.length || 1));
    else if (C.key === "Enter") {
      C.preventDefault();
      const k = w[u];
      k && ((T = k.onSelect) == null || T.call(k), n());
    }
  }, $ = (C) => {
    C.target === C.currentTarget && n();
  };
  if (!_ || !t) return null;
  let L = 0;
  const z = /* @__PURE__ */ e(
    "div",
    {
      className: A.backdrop,
      onClick: $,
      onKeyDown: g,
      role: "presentation",
      children: /* @__PURE__ */ l(
        "div",
        {
          ref: a,
          id: y,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": "Command Palette",
          className: `${A.palette} ${r}`.trim(),
          children: [
            /* @__PURE__ */ l("div", { className: A.searchRow, children: [
              /* @__PURE__ */ e("span", { className: A.searchIcon, "aria-hidden": "true", children: /* @__PURE__ */ l("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
                /* @__PURE__ */ e("circle", { cx: "11", cy: "11", r: "8" }),
                /* @__PURE__ */ e("line", { x1: "21", y1: "21", x2: "16.65", y2: "16.65" })
              ] }) }),
              /* @__PURE__ */ e(
                "input",
                {
                  ref: f,
                  type: "text",
                  value: p,
                  onChange: (C) => m(C.target.value),
                  placeholder: o,
                  className: A.input
                }
              ),
              /* @__PURE__ */ e("kbd", { className: A.escBadge, onClick: n, children: "ESC" })
            ] }),
            /* @__PURE__ */ e("div", { className: A.resultsList, role: "listbox", children: w.length === 0 ? /* @__PURE__ */ e("div", { className: A.empty, children: i }) : b.map((C) => /* @__PURE__ */ l("div", { children: [
              /* @__PURE__ */ e("div", { className: A.groupLabel, children: C.group }),
              C.items.map((T) => {
                const k = L++, S = k === u;
                return /* @__PURE__ */ l(
                  "div",
                  {
                    role: "option",
                    "aria-selected": S,
                    onClick: () => {
                      var H;
                      (H = T.onSelect) == null || H.call(T), n();
                    },
                    onMouseEnter: () => h(k),
                    className: `${A.item} ${S ? A.item_active : ""}`,
                    children: [
                      /* @__PURE__ */ l("div", { className: A.itemLeft, children: [
                        T.icon && /* @__PURE__ */ e("span", { className: A.itemIcon, children: T.icon }),
                        /* @__PURE__ */ e("span", { children: T.label })
                      ] }),
                      T.shortcut && /* @__PURE__ */ e("span", { className: A.itemShortcut, children: T.shortcut })
                    ]
                  },
                  T.id
                );
              })
            ] }, C.group)) }),
            /* @__PURE__ */ l("div", { className: A.footer, children: [
              /* @__PURE__ */ l("div", { className: A.footerTips, children: [
                /* @__PURE__ */ l("span", { children: [
                  /* @__PURE__ */ e("span", { className: A.keyHint, children: "↑↓" }),
                  " Navigate"
                ] }),
                /* @__PURE__ */ l("span", { children: [
                  /* @__PURE__ */ e("span", { className: A.keyHint, children: "↵" }),
                  " Select"
                ] }),
                /* @__PURE__ */ l("span", { children: [
                  /* @__PURE__ */ e("span", { className: A.keyHint, children: "ESC" }),
                  " Close"
                ] })
              ] }),
              /* @__PURE__ */ e("span", { children: "Chiti Console Engine" })
            ] })
          ]
        }
      )
    }
  );
  return typeof document < "u" ? fe(z, document.body) : null;
});
Ar.displayName = "ChitiCommand";
const Rr = "_container_13gid_6", Fr = "_label_13gid_15", Gr = "_trigger_13gid_23", Hr = "_trigger_open_13gid_48", qr = "_triggerContent_13gid_58", Wr = "_calendarIcon_13gid_64", Vr = "_placeholder_13gid_71", Or = "_popover_13gid_76", Kr = "_navHeader_13gid_104", Pr = "_navButton_13gid_117", Yr = "_selectJump_13gid_135", Ur = "_weekdaysRow_13gid_147", Jr = "_weekday_13gid_147", Xr = "_daysGrid_13gid_162", Zr = "_dayCell_13gid_168", Qr = "_day_selected_13gid_186", ea = "_day_today_13gid_190", ta = "_day_outside_13gid_207", M = {
  container: Rr,
  label: Fr,
  trigger: Gr,
  trigger_open: Hr,
  triggerContent: qr,
  calendarIcon: Wr,
  placeholder: Vr,
  popover: Or,
  navHeader: Kr,
  navButton: Pr,
  selectJump: Yr,
  weekdaysRow: Ur,
  weekday: Jr,
  daysGrid: Xr,
  dayCell: Zr,
  day_selected: Qr,
  day_today: ea,
  day_outside: ta
}, na = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
], oa = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
function we(t) {
  if (!t) return null;
  const n = typeof t == "string" ? new Date(t) : t;
  return isNaN(n.getTime()) ? null : n;
}
function sa(t) {
  const n = t.getFullYear(), s = String(t.getMonth() + 1).padStart(2, "0"), o = String(t.getDate()).padStart(2, "0");
  return `${n}-${s}-${o}`;
}
const ia = B(({
  value: t,
  defaultValue: n,
  onChange: s,
  placeholder: o = "Select date...",
  label: i,
  minDate: r,
  maxDate: c,
  disabled: a = !1,
  className: d = "",
  id: y
}, p) => {
  const m = J(), u = y || `chiti-datepicker-${m}`, [h, _] = D(!1), [v, f] = D(we(t || n)), N = v || /* @__PURE__ */ new Date(), [b, w] = D(N.getFullYear()), [g, $] = D(N.getMonth()), L = U(null);
  V(() => {
    if (t !== void 0) {
      const I = we(t);
      f(I), I && (w(I.getFullYear()), $(I.getMonth()));
    }
  }, [t]), V(() => {
    function I(K) {
      L.current && !L.current.contains(K.target) && _(!1);
    }
    function F(K) {
      K.key === "Escape" && _(!1);
    }
    return h && (document.addEventListener("mousedown", I), document.addEventListener("keydown", F)), () => {
      document.removeEventListener("mousedown", I), document.removeEventListener("keydown", F);
    };
  }, [h]);
  const z = () => {
    g === 0 ? ($(11), w((I) => I - 1)) : $((I) => I - 1);
  }, C = () => {
    g === 11 ? ($(0), w((I) => I + 1)) : $((I) => I + 1);
  }, T = (I) => {
    const F = new Date(b, g, I);
    r && F < r || c && F > c || (t === void 0 && f(F), s == null || s(F), _(!1));
  }, k = new Date(b, g, 1).getDay(), S = new Date(b, g + 1, 0).getDate(), H = new Date(b, g, 0).getDate(), O = /* @__PURE__ */ new Date(), ue = O.getFullYear() === b && O.getMonth() === g;
  return /* @__PURE__ */ l("div", { ref: L, className: `${M.container} ${d}`.trim(), children: [
    i && /* @__PURE__ */ e("label", { htmlFor: u, className: M.label, children: i }),
    /* @__PURE__ */ l(
      "button",
      {
        ref: p,
        id: u,
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": h,
        disabled: a,
        onClick: () => !a && _((I) => !I),
        className: `${M.trigger} ${h ? M.trigger_open : ""}`,
        children: [
          /* @__PURE__ */ l("span", { className: M.triggerContent, children: [
            /* @__PURE__ */ e("span", { className: M.calendarIcon, "aria-hidden": "true", children: /* @__PURE__ */ l("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
              /* @__PURE__ */ e("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2", ry: "2" }),
              /* @__PURE__ */ e("line", { x1: "16", y1: "2", x2: "16", y2: "6" }),
              /* @__PURE__ */ e("line", { x1: "8", y1: "2", x2: "8", y2: "6" }),
              /* @__PURE__ */ e("line", { x1: "3", y1: "10", x2: "21", y2: "10" })
            ] }) }),
            v ? /* @__PURE__ */ e("span", { children: sa(v) }) : /* @__PURE__ */ e("span", { className: M.placeholder, children: o })
          ] }),
          /* @__PURE__ */ e("span", { className: M.calendarIcon, "aria-hidden": "true", children: /* @__PURE__ */ e("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: /* @__PURE__ */ e("polyline", { points: "6 9 12 15 18 9" }) }) })
        ]
      }
    ),
    h && /* @__PURE__ */ l("div", { className: M.popover, role: "dialog", "aria-label": "Calendar", children: [
      /* @__PURE__ */ l("div", { className: M.navHeader, children: [
        /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            "aria-label": "Previous month",
            onClick: z,
            className: M.navButton,
            children: "←"
          }
        ),
        /* @__PURE__ */ l("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
          /* @__PURE__ */ e(
            "select",
            {
              "aria-label": "Select month",
              value: g,
              onChange: (I) => $(Number(I.target.value)),
              className: M.selectJump,
              children: na.map((I, F) => /* @__PURE__ */ e("option", { value: F, children: I.slice(0, 3) }, I))
            }
          ),
          /* @__PURE__ */ e(
            "select",
            {
              "aria-label": "Select year",
              value: b,
              onChange: (I) => w(Number(I.target.value)),
              className: M.selectJump,
              children: Array.from({ length: 141 }, (I, F) => 1910 + F).map((I) => /* @__PURE__ */ e("option", { value: I, children: I }, I))
            }
          )
        ] }),
        /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            "aria-label": "Next month",
            onClick: C,
            className: M.navButton,
            children: "→"
          }
        )
      ] }),
      /* @__PURE__ */ e("div", { className: M.weekdaysRow, children: oa.map((I) => /* @__PURE__ */ e("span", { className: M.weekday, children: I }, I)) }),
      /* @__PURE__ */ l("div", { className: M.daysGrid, role: "grid", children: [
        Array.from({ length: k }, (I, F) => {
          const K = H - k + F + 1;
          return /* @__PURE__ */ e("div", { className: `${M.dayCell} ${M.day_outside}`, children: K }, `prev-${K}`);
        }),
        Array.from({ length: S }, (I, F) => {
          const K = F + 1, x = new Date(b, g, K), j = r ? x < new Date(r.getFullYear(), r.getMonth(), r.getDate()) : !1, me = c ? x > new Date(c.getFullYear(), c.getMonth(), c.getDate()) : !1, ye = j || me, be = ue && O.getDate() === K, Qe = v && v.getFullYear() === b && v.getMonth() === g && v.getDate() === K;
          return /* @__PURE__ */ e(
            "button",
            {
              type: "button",
              disabled: ye,
              onClick: () => !ye && T(K),
              className: `${M.dayCell} ${be ? M.day_today : ""} ${Qe ? M.day_selected : ""}`,
              children: K
            },
            `cur-${K}`
          );
        })
      ] })
    ] })
  ] });
});
ia.displayName = "ChitiDatePicker";
const ra = "_container_1hoh3_1", aa = "_labelRow_1hoh3_10", ca = "_label_1hoh3_10", la = "_requiredIndicator_1hoh3_27", da = "_counter_1hoh3_32", _a = "_textarea_1hoh3_38", ua = "_textarea_error_1hoh3_61", pa = "_helperText_1hoh3_80", ma = "_errorMessage_1hoh3_86", ae = {
  container: ra,
  labelRow: aa,
  label: ca,
  requiredIndicator: la,
  counter: da,
  textarea: _a,
  textarea_error: ua,
  helperText: pa,
  errorMessage: ma
}, ha = B(
  ({
    id: t,
    label: n,
    helperText: s,
    errorMessage: o,
    error: i = !1,
    showCount: r = !1,
    maxLength: c,
    value: a,
    defaultValue: d,
    className: y = "",
    containerClassName: p = "",
    required: m,
    disabled: u,
    ...h
  }, _) => {
    const v = J(), f = t || `chiti-textarea-${v}`, N = `${f}-helper`, b = `${f}-error`, w = !!(i || o), g = [w && o ? b : null, s ? N : null].filter(Boolean).join(" ") || void 0, $ = typeof a == "string" ? a.length : typeof d == "string" ? d.length : 0;
    return /* @__PURE__ */ l("div", { className: `${ae.container} ${p}`.trim(), children: [
      (n || r) && /* @__PURE__ */ l("div", { className: ae.labelRow, children: [
        n ? /* @__PURE__ */ l("label", { htmlFor: f, className: ae.label, children: [
          n,
          m && /* @__PURE__ */ e("span", { className: ae.requiredIndicator, "aria-hidden": "true", children: "*" })
        ] }) : /* @__PURE__ */ e("span", {}),
        r && /* @__PURE__ */ e("span", { className: ae.counter, children: c ? `${$}/${c}` : $ })
      ] }),
      /* @__PURE__ */ e(
        "textarea",
        {
          ref: _,
          id: f,
          value: a,
          defaultValue: d,
          maxLength: c,
          required: m,
          disabled: u,
          "aria-required": m ? "true" : void 0,
          "aria-invalid": w ? "true" : void 0,
          "aria-describedby": g,
          className: `${ae.textarea} ${w ? ae.textarea_error : ""} ${y}`.trim(),
          ...h
        }
      ),
      w && o && /* @__PURE__ */ e("div", { id: b, role: "alert", className: ae.errorMessage, children: o }),
      s && /* @__PURE__ */ e("div", { id: N, className: ae.helperText, children: s })
    ] });
  }
);
ha.displayName = "ChitiTextarea";
const ya = "_wrapper_ensv9_1", va = "_label_ensv9_8", fa = "_label_disabled_ensv9_17", ba = "_input_ensv9_22", ga = "_textGroup_ensv9_37", $a = "_title_ensv9_43", ka = "_description_ensv9_50", Na = "_errorMessage_ensv9_56", de = {
  wrapper: ya,
  label: va,
  label_disabled: fa,
  input: ba,
  textGroup: ga,
  title: $a,
  description: ka,
  errorMessage: Na
}, wa = B(
  ({
    id: t,
    label: n,
    description: s,
    errorMessage: o,
    disabled: i,
    required: r,
    className: c = "",
    containerClassName: a = "",
    ...d
  }, y) => {
    const p = J(), m = t || `chiti-checkbox-${p}`, u = `${m}-desc`, h = `${m}-err`, _ = [o ? h : null, s ? u : null].filter(Boolean).join(" ") || void 0;
    return /* @__PURE__ */ l("div", { className: `${de.wrapper} ${a}`.trim(), children: [
      /* @__PURE__ */ l(
        "label",
        {
          htmlFor: m,
          className: `${de.label} ${i ? de.label_disabled : ""}`.trim(),
          children: [
            /* @__PURE__ */ e(
              "input",
              {
                ref: y,
                id: m,
                type: "checkbox",
                disabled: i,
                required: r,
                "aria-invalid": o ? "true" : void 0,
                "aria-describedby": _,
                className: `${de.input} ${c}`.trim(),
                ...d
              }
            ),
            (n || s) && /* @__PURE__ */ l("span", { className: de.textGroup, children: [
              n && /* @__PURE__ */ e("span", { className: de.title, children: n }),
              s && /* @__PURE__ */ e("span", { id: u, className: de.description, children: s })
            ] })
          ]
        }
      ),
      o && /* @__PURE__ */ e("div", { id: h, role: "alert", className: de.errorMessage, children: o })
    ] });
  }
);
wa.displayName = "ChitiCheckbox";
const Ca = "_group_11kyi_1", xa = "_legend_11kyi_11", za = "_options_11kyi_19", Ia = "_options_horizontal_11kyi_25", Ta = "_option_11kyi_19", Ba = "_option_disabled_11kyi_43", La = "_option_selected_11kyi_48", Da = "_input_11kyi_58", Sa = "_textGroup_11kyi_73", Ea = "_optionLabel_11kyi_79", Ma = "_optionDesc_11kyi_86", ja = "_errorMessage_11kyi_92", Z = {
  group: Ca,
  legend: xa,
  options: za,
  options_horizontal: Ia,
  option: Ta,
  option_disabled: Ba,
  option_selected: La,
  input: Da,
  textGroup: Sa,
  optionLabel: Ea,
  optionDesc: Ma,
  errorMessage: ja
}, Mc = ({
  name: t,
  label: n,
  options: s,
  value: o,
  defaultValue: i,
  onChange: r,
  orientation: c = "vertical",
  errorMessage: a,
  required: d,
  disabled: y,
  className: p = ""
}) => {
  const m = J(), u = t || `chiti-radio-${m}`, h = `${u}-err`;
  return /* @__PURE__ */ l(
    "fieldset",
    {
      className: `${Z.group} ${p}`.trim(),
      "aria-invalid": a ? "true" : void 0,
      "aria-describedby": a ? h : void 0,
      disabled: y,
      children: [
        n && /* @__PURE__ */ l("legend", { className: Z.legend, children: [
          n,
          d && /* @__PURE__ */ e("span", { "aria-hidden": "true", children: " *" })
        ] }),
        /* @__PURE__ */ e(
          "div",
          {
            role: "radiogroup",
            "aria-orientation": c,
            className: `${Z.options} ${c === "horizontal" ? Z.options_horizontal : ""}`.trim(),
            children: s.map((_) => {
              const v = o !== void 0 ? o === _.value : void 0, f = !!(y || _.disabled), N = `${u}-${_.value}`;
              return /* @__PURE__ */ l(
                "label",
                {
                  htmlFor: N,
                  className: `${Z.option} ${v ? Z.option_selected : ""} ${f ? Z.option_disabled : ""}`.trim(),
                  children: [
                    /* @__PURE__ */ e(
                      "input",
                      {
                        id: N,
                        type: "radio",
                        name: u,
                        value: _.value,
                        checked: v,
                        defaultChecked: o === void 0 ? i === _.value : void 0,
                        disabled: f,
                        required: d,
                        onChange: () => r == null ? void 0 : r(_.value),
                        className: Z.input
                      }
                    ),
                    /* @__PURE__ */ l("span", { className: Z.textGroup, children: [
                      /* @__PURE__ */ e("span", { className: Z.optionLabel, children: _.label }),
                      _.description && /* @__PURE__ */ e("span", { className: Z.optionDesc, children: _.description })
                    ] })
                  ]
                },
                _.value
              );
            })
          }
        ),
        a && /* @__PURE__ */ e("div", { id: h, role: "alert", className: Z.errorMessage, children: a })
      ]
    }
  );
}, Aa = "_container_om4yu_1", Ra = "_label_om4yu_8", Fa = "_dropzone_om4yu_14", Ga = "_dropzone_disabled_om4yu_30", Ha = "_dropzone_active_om4yu_31", qa = "_dropzone_error_om4yu_46", Wa = "_primaryText_om4yu_50", Va = "_hint_om4yu_56", Oa = "_hiddenInput_om4yu_61", Ka = "_fileList_om4yu_70", Pa = "_fileItem_om4yu_79", Ya = "_fileMeta_om4yu_92", Ua = "_fileName_om4yu_99", Ja = "_fileSize_om4yu_105", Xa = "_removeButton_om4yu_111", Za = "_errorMessage_om4yu_126", q = {
  container: Aa,
  label: Ra,
  dropzone: Fa,
  dropzone_disabled: Ga,
  dropzone_active: Ha,
  dropzone_error: qa,
  primaryText: Wa,
  hint: Va,
  hiddenInput: Oa,
  fileList: Ka,
  fileItem: Pa,
  fileMeta: Ya,
  fileName: Ua,
  fileSize: Ja,
  removeButton: Xa,
  errorMessage: Za
};
function Ce(t) {
  return t < 1024 ? `${t} B` : t < 1024 * 1024 ? `${(t / 1024).toFixed(1)} KB` : `${(t / (1024 * 1024)).toFixed(1)} MB`;
}
const jc = ({
  id: t,
  label: n,
  hint: s = "Click or drag & drop files here",
  accept: o,
  multiple: i = !1,
  maxSizeBytes: r,
  disabled: c = !1,
  files: a,
  onFilesChange: d,
  errorMessage: y,
  className: p = ""
}) => {
  const m = J(), u = t || `chiti-upload-${m}`, h = U(null), [_, v] = D([]), [f, N] = D(!1), [b, w] = D(null), g = a ?? _, $ = y || b, L = (k) => {
    if (!k || k.length === 0) return;
    const S = Array.from(k);
    if (r) {
      const O = S.find((ue) => ue.size > r);
      if (O) {
        w(`"${O.name}" exceeds max size (${Ce(r)}).`);
        return;
      }
    }
    w(null);
    const H = i ? [...g, ...S] : [S[0]];
    a === void 0 && v(H), d == null || d(H);
  }, z = (k) => {
    const S = g.filter((H, O) => O !== k);
    a === void 0 && v(S), d == null || d(S);
  }, C = (k) => {
    k.preventDefault(), N(!1), !c && L(k.dataTransfer.files);
  }, T = (k) => {
    var S;
    c || (k.key === "Enter" || k.key === " ") && (k.preventDefault(), (S = h.current) == null || S.click());
  };
  return /* @__PURE__ */ l("div", { className: `${q.container} ${p}`.trim(), children: [
    n && /* @__PURE__ */ e("label", { htmlFor: u, className: q.label, children: n }),
    /* @__PURE__ */ l(
      "div",
      {
        role: "button",
        tabIndex: c ? -1 : 0,
        "aria-disabled": c ? "true" : void 0,
        onClick: () => {
          var k;
          return !c && ((k = h.current) == null ? void 0 : k.click());
        },
        onKeyDown: T,
        onDragOver: (k) => {
          k.preventDefault(), c || N(!0);
        },
        onDragLeave: () => N(!1),
        onDrop: C,
        className: `${q.dropzone} ${f ? q.dropzone_active : ""} ${c ? q.dropzone_disabled : ""} ${$ ? q.dropzone_error : ""}`.trim(),
        children: [
          /* @__PURE__ */ l("span", { className: q.primaryText, children: [
            "Choose file",
            i ? "s" : ""
          ] }),
          s && /* @__PURE__ */ e("span", { className: q.hint, children: s }),
          /* @__PURE__ */ e(
            "input",
            {
              ref: h,
              id: u,
              type: "file",
              accept: o,
              multiple: i,
              disabled: c,
              onChange: (k) => L(k.target.files),
              className: q.hiddenInput
            }
          )
        ]
      }
    ),
    g.length > 0 && /* @__PURE__ */ e("ul", { className: q.fileList, "aria-label": "Selected files", children: g.map((k, S) => /* @__PURE__ */ l("li", { className: q.fileItem, children: [
      /* @__PURE__ */ l("span", { className: q.fileMeta, children: [
        /* @__PURE__ */ e("span", { className: q.fileName, children: k.name }),
        /* @__PURE__ */ e("span", { className: q.fileSize, children: Ce(k.size) })
      ] }),
      !c && /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          onClick: () => z(S),
          className: q.removeButton,
          "aria-label": `Remove ${k.name}`,
          children: "Remove"
        }
      )
    ] }, `${k.name}-${k.size}-${S}`)) }),
    $ && /* @__PURE__ */ e("div", { role: "alert", className: q.errorMessage, children: $ })
  ] });
}, Qa = "_alert_8675b_1", ec = "_info_8675b_14", tc = "_success_8675b_19", nc = "_warning_8675b_24", oc = "_error_8675b_29", sc = "_body_8675b_34", ic = "_icon_8675b_42", rc = "_content_8675b_49", ac = "_title_8675b_56", cc = "_description_8675b_63", lc = "_actions_8675b_69", dc = "_dismiss_8675b_76", ce = {
  alert: Qa,
  info: ec,
  success: tc,
  warning: nc,
  error: oc,
  body: sc,
  icon: ic,
  content: rc,
  title: ac,
  description: cc,
  actions: lc,
  dismiss: dc
}, Ac = ({
  variant: t = "info",
  title: n,
  description: s,
  icon: o,
  action: i,
  onDismiss: r,
  dismissLabel: c = "Dismiss alert",
  children: a,
  className: d = "",
  ...y
}) => /* @__PURE__ */ l(
  "div",
  {
    role: t === "error" || t === "warning" ? "alert" : "status",
    className: `${ce.alert} ${ce[t]} ${d}`.trim(),
    ...y,
    children: [
      /* @__PURE__ */ l("div", { className: ce.body, children: [
        o && /* @__PURE__ */ e("span", { className: ce.icon, "aria-hidden": "true", children: o }),
        /* @__PURE__ */ l("div", { className: ce.content, children: [
          n && /* @__PURE__ */ e("div", { className: ce.title, children: n }),
          (s || a) && /* @__PURE__ */ e("div", { className: ce.description, children: s || a })
        ] })
      ] }),
      (i || r) && /* @__PURE__ */ l("div", { className: ce.actions, children: [
        i,
        r && /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            onClick: r,
            "aria-label": c,
            className: ce.dismiss,
            children: "×"
          }
        )
      ] })
    ]
  }
), _c = "_nav_l6elu_1", uc = "_button_l6elu_8", pc = "_button_active_l6elu_40", mc = "_ellipsis_l6elu_47", pe = {
  nav: _c,
  button: uc,
  button_active: pc,
  ellipsis: mc
};
function hc(t, n, s) {
  if (n <= 5 + s * 2)
    return Array.from({ length: n }, (c, a) => a + 1);
  const o = Math.max(2, t - s), i = Math.min(n - 1, t + s), r = [1];
  o > 2 && r.push("ellipsis");
  for (let c = o; c <= i; c += 1) r.push(c);
  return i < n - 1 && r.push("ellipsis"), r.push(n), r;
}
const Rc = ({
  page: t,
  totalPages: n,
  onPageChange: s,
  siblingCount: o = 1,
  ariaLabel: i = "Pagination",
  className: r = ""
}) => {
  if (n <= 1) return null;
  const c = hc(t, n, o);
  return /* @__PURE__ */ l("nav", { "aria-label": i, className: `${pe.nav} ${r}`.trim(), children: [
    /* @__PURE__ */ e(
      "button",
      {
        type: "button",
        className: pe.button,
        disabled: t <= 1,
        onClick: () => s(t - 1),
        "aria-label": "Previous page",
        children: "Prev"
      }
    ),
    c.map(
      (a, d) => a === "ellipsis" ? /* @__PURE__ */ e("span", { className: pe.ellipsis, "aria-hidden": "true", children: "…" }, `ellipsis-${d}`) : /* @__PURE__ */ e(
        "button",
        {
          type: "button",
          onClick: () => s(a),
          "aria-current": a === t ? "page" : void 0,
          "aria-label": `Page ${a}`,
          className: `${pe.button} ${a === t ? pe.button_active : ""}`.trim(),
          children: a
        },
        a
      )
    ),
    /* @__PURE__ */ e(
      "button",
      {
        type: "button",
        className: pe.button,
        disabled: t >= n,
        onClick: () => s(t + 1),
        "aria-label": "Next page",
        children: "Next"
      }
    )
  ] });
}, yc = "_card_19qoq_1", vc = "_topRow_19qoq_13", fc = "_label_19qoq_20", bc = "_icon_19qoq_28", gc = "_value_19qoq_34", $c = "_footer_19qoq_42", kc = "_delta_up_19qoq_50", Nc = "_delta_down_19qoq_55", wc = "_delta_neutral_19qoq_60", le = {
  card: yc,
  topRow: vc,
  label: fc,
  icon: bc,
  value: gc,
  footer: $c,
  delta_up: kc,
  delta_down: Nc,
  delta_neutral: wc
}, Fc = ({
  label: t,
  value: n,
  icon: s,
  delta: o,
  trend: i = "neutral",
  helperText: r,
  className: c = "",
  ...a
}) => {
  const d = i === "up" ? le.delta_up : i === "down" ? le.delta_down : le.delta_neutral;
  return /* @__PURE__ */ l("div", { className: `${le.card} ${c}`.trim(), ...a, children: [
    /* @__PURE__ */ l("div", { className: le.topRow, children: [
      /* @__PURE__ */ e("span", { className: le.label, children: t }),
      s && /* @__PURE__ */ e("span", { className: le.icon, "aria-hidden": "true", children: s })
    ] }),
    /* @__PURE__ */ e("div", { className: le.value, children: n }),
    (o || r) && /* @__PURE__ */ l("div", { className: le.footer, children: [
      o && /* @__PURE__ */ e("span", { className: d, children: o }),
      r && /* @__PURE__ */ e("span", { children: r })
    ] })
  ] });
};
export {
  Xe as Avatar,
  Ze as AvatarGroup,
  Ac as ChitiAlert,
  Ec as ChitiAvatar,
  Hn as ChitiBadge,
  Ic as ChitiButton,
  he as ChitiCard,
  wa as ChitiCheckbox,
  Ar as ChitiCommand,
  ia as ChitiDatePicker,
  Sc as ChitiDrawer,
  jc as ChitiFileUpload,
  ln as ChitiInput,
  ke as ChitiModal,
  De as ChitiModalRoot,
  Rc as ChitiPagination,
  Mc as ChitiRadioGroup,
  Gi as ChitiRating,
  Ii as ChitiSearchBar,
  Fo as ChitiSelect,
  Tc as ChitiSkeleton,
  Fc as ChitiStatCard,
  tr as ChitiStepper,
  Dc as ChitiTable,
  Bc as ChitiTabs,
  ha as ChitiTextarea,
  Lc as ChitiToast,
  Nn as ChitiToggle,
  Ns as ChitiTooltip,
  Oe as Drawer,
  Ue as DrawerBody,
  Ye as DrawerDescription,
  Je as DrawerFooter,
  Ke as DrawerHeader,
  Pe as DrawerTitle,
  Le as Skeleton,
  je as Tab,
  Me as TabList,
  Ae as TabPanel,
  Fe as Table,
  He as TableBody,
  Ve as TableCell,
  We as TableHead,
  Ge as TableHeader,
  qe as TableRow,
  Ee as Tabs,
  hs as ToastProvider,
  tt as useHaptic,
  us as useToast
};
