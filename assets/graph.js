"use strict";

let mathChartSequence = 0;
const chartFaNumber = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 3 });

function chartFormat(value) {
  if (Math.abs(value) < 1e-9) return "۰";
  return chartFaNumber.format(Number(value.toFixed(3)));
}

function chartStep(span, targetCount) {
  const rough = span / targetCount;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const fraction = rough / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

function chartTicks(min, max, targetCount, explicitStep) {
  const step = explicitStep || chartStep(max - min, targetCount || 6);
  const first = Math.ceil((min - step * 1e-8) / step) * step;
  const ticks = [];
  for (let value = first, count = 0; value <= max + step * 1e-8 && count < 20; value += step, count++) {
    ticks.push({ value: Number(value.toPrecision(12)), label: chartFormat(value) });
  }
  return ticks;
}

function renderMathChart(options) {
  const config = options || {};
  const xMin = Number(config.xMin), xMax = Number(config.xMax);
  const yMin = Number(config.yMin), yMax = Number(config.yMax);
  if (![xMin, xMax, yMin, yMax].every(Number.isFinite) || xMin >= xMax || yMin >= yMax) {
    throw new Error("محدودهٔ نمودار معتبر نیست.");
  }

  const width = 640, height = 420;
  const left = 78, right = 24, top = 26, bottom = 58;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const x = value => left + (value - xMin) / (xMax - xMin) * plotWidth;
  const y = value => top + (yMax - value) / (yMax - yMin) * plotHeight;
  const id = "math-chart-clip-" + (++mathChartSequence);
  const xTicks = config.xTicks || chartTicks(xMin, xMax, 6, config.xStep);
  const yTicks = config.yTicks || chartTicks(yMin, yMax, 5, config.yStep);
  const escape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const svgId = config.svgId ? ' id="' + escape(config.svgId) + '"' : "";
  let svg = '<svg class="math-chart"' + svgId + ' viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + escape(config.ariaLabel || "نمودار تابع") + '" preserveAspectRatio="xMidYMid meet">';
  svg += '<defs><clipPath id="' + id + '"><rect x="' + left + '" y="' + top + '" width="' + plotWidth + '" height="' + plotHeight + '"/></clipPath></defs>';
  svg += '<rect class="chart-background" x="' + left + '" y="' + top + '" width="' + plotWidth + '" height="' + plotHeight + '" rx="4"/>';

  xTicks.forEach(tick => {
    const px = x(tick.value);
    svg += '<line class="graph-grid" x1="' + px + '" y1="' + top + '" x2="' + px + '" y2="' + (top + plotHeight) + '"/>';
    svg += '<line class="chart-tick" x1="' + px + '" y1="' + (top + plotHeight) + '" x2="' + px + '" y2="' + (top + plotHeight + 5) + '"/>';
    svg += '<text class="graph-label chart-tick-label" x="' + px + '" y="' + (height - 31) + '" text-anchor="middle">' + escape(tick.label) + '</text>';
  });
  yTicks.forEach(tick => {
    const py = y(tick.value);
    svg += '<line class="graph-grid" x1="' + left + '" y1="' + py + '" x2="' + (left + plotWidth) + '" y2="' + py + '"/>';
    svg += '<line class="chart-tick" x1="' + (left - 5) + '" y1="' + py + '" x2="' + left + '" y2="' + py + '"/>';
    svg += '<text class="graph-label chart-tick-label" x="' + (left - 11) + '" y="' + (py + 4) + '" text-anchor="end">' + escape(tick.label) + '</text>';
  });

  if (xMin <= 0 && xMax >= 0) {
    svg += '<line class="graph-axis" x1="' + x(0) + '" y1="' + top + '" x2="' + x(0) + '" y2="' + (top + plotHeight) + '"/>';
  }
  if (yMin <= 0 && yMax >= 0) {
    svg += '<line class="graph-axis" x1="' + left + '" y1="' + y(0) + '" x2="' + (left + plotWidth) + '" y2="' + y(0) + '"/>';
  }

  (config.curves || []).forEach(curve => {
    if (typeof curve.fn !== "function") return;
    const count = curve.samples || 620;
    let path = "", active = false, previousY = null;
    for (let index = 0; index <= count; index++) {
      const valueX = xMin + (xMax - xMin) * index / count;
      let valueY;
      try { valueY = curve.fn(valueX); } catch (error) { valueY = NaN; }
      const valid = Number.isFinite(valueY) && Math.abs(valueY) < 1e9 &&
        valueY >= yMin - (yMax - yMin) * 0.25 && valueY <= yMax + (yMax - yMin) * 0.25;
      if (!valid || (active && previousY !== null && Math.abs(valueY - previousY) > (yMax - yMin) * 0.7)) {
        active = false;
        previousY = null;
        if (!valid) continue;
      }
      path += (active ? " L " : " M ") + x(valueX).toFixed(2) + " " + y(valueY).toFixed(2);
      active = true;
      previousY = valueY;
    }
    svg += '<path class="graph-curve" clip-path="url(#' + id + ')" d="' + path + '"/>';
  });

  (config.points || []).forEach(point => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < xMin || point.x > xMax || point.y < yMin || point.y > yMax) return;
    svg += '<circle class="' + (point.filled === false ? "endpoint-open" : "chart-marker endpoint-closed") + '" cx="' + x(point.x) + '" cy="' + y(point.y) + '" r="6"/>';
    if (point.label) {
      svg += '<text class="chart-point-label" x="' + (x(point.x) + 10) + '" y="' + (y(point.y) - 10) + '">' + escape(point.label) + '</text>';
    }
  });

  svg += '<text class="graph-label chart-axis-label" x="' + (left + plotWidth) + '" y="' + (height - 7) + '" text-anchor="end">' + escape(config.xLabel || "x") + '</text>';
  svg += '<text class="graph-label chart-axis-label" x="' + (left + 7) + '" y="' + (top + 12) + '">' + escape(config.yLabel || "y") + '</text>';
  svg += '</svg>';
  return { svg, x, y, width, height, plot: { left, top, width: plotWidth, height: plotHeight } };
}
