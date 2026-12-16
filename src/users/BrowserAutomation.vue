<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { runBrowser, type BrowserStep } from "./api";
import "./automation.css";

const actions = { click: "点击", fill: "填写", press: "按键", wait: "等待可见", screenshot: "截图" };
const keys = ["Enter", "Tab", "Escape", "Space", "ArrowDown", "ArrowUp", "PageDown", "PageUp"];
const url = ref("");
const fullPage = ref(false);
let nextId = 0;
const steps = ref<(BrowserStep & { id: number })[]>([]);
const captures = computed(() => steps.value.filter(step => step.action === "screenshot").length);
const busy = ref(false);
const error = ref("");
const status = ref("");
const results = ref<{ label: string; url: string; file: string }[]>([]);
const selected = ref(0);
const current = computed(() => results.value[selected.value]);
const heading = ref<HTMLElement>();
let request: AbortController | undefined;

function step(action: BrowserStep["action"], selector = "", value = "") {
  return { id: ++nextId, action, selector, value };
}

function move(index: number, direction: number) {
  const [item] = steps.value.splice(index, 1);
  steps.value.splice(index + direction, 0, item);
}

function clearResults() {
  for (const result of results.value) URL.revokeObjectURL(result.url);
  results.value = [];
  selected.value = 0;
  error.value = status.value = "";
}

function reset(example: boolean) {
  clearResults();
  url.value = example ? "/workspace.html#users" : "";
  steps.value = example ? [
    step("screenshot"),
    step("fill", "#user-name-search", "示例用户一"),
    step("wait", '.directory-panel[aria-busy="false"]'),
  ] : [];
  fullPage.value = false;
}

onBeforeUnmount(() => {
  request?.abort();
  clearResults();
});

async function submit() {
  if (busy.value) return;
  clearResults();
  const controller = new AbortController();
  request = controller;
  busy.value = true;
  status.value = "正在执行，最长等待 60 秒。";
  try {
    const plan = steps.value.map(({ action, selector, value }) => ({
      action, selector: action === "screenshot" ? "" : selector.trim(),
      value: action === "fill" || action === "press" ? value : "",
    }));
    const images = await runBrowser(url.value.trim(), plan, fullPage.value, controller.signal);
    if (controller.signal.aborted) return;
    for (const image of images) {
      const bytes = Uint8Array.from(atob(image.png), c => c.charCodeAt(0));
      results.value.push({
        label: image.step ? "第 " + image.step + " 步" : "最终截图",
        url: URL.createObjectURL(new Blob([bytes], { type: "image/png" })),
        file: "screenshot-" + (image.step ?? "final") + ".png",
      });
    }
    selected.value = results.value.length - 1;
    status.value = "执行完成，已获取 " + results.value.length + " 张截图。";
    await nextTick();
    heading.value?.focus();
  } catch (cause) {
    status.value = controller.signal.aborted ? "已取消任务。" : "";
    if (!controller.signal.aborted)
      error.value = cause instanceof Error && !(cause instanceof TypeError)
        ? cause.message : "无法连接浏览器服务，请稍后重试。";
  } finally {
    request = undefined;
    busy.value = false;
  }
}
</script>

<template>
  <div class="automation">
    <form class="panel automation-form" @submit.prevent="submit">
      <fieldset :disabled="busy">
        <div class="automation-row">
          <label for="browser-url" class="automation-label">目标网址</label>
          <div class="automation-links">
            <button type="button" @click="reset(true)">载入搜索示例</button>
            <button v-if="url || steps.length" type="button" @click="reset(false)">清空</button>
          </div>
        </div>
        <input id="browser-url" v-model="url" placeholder="https://example.com" required
          inputmode="url" autocomplete="off" spellcheck="false" maxlength="4096" aria-describedby="url-hint" />
        <p id="url-hint" class="analysis-detail">支持公开的 HTTP 和 HTTPS 网页。每次运行都会打开新的 Chromium 会话。</p>

        <div class="automation-row steps-heading">
          <h2>操作步骤 <small>{{ steps.length }} / 15</small></h2>
          <button type="button" class="add-step" :disabled="steps.length >= 15" @click="steps.push(step('click'))">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" /></svg>
            添加步骤
          </button>
        </div>
        <p v-if="!steps.length" class="empty-steps">直接运行可截取初始页面。添加步骤可在截图前操作网页。</p>
        <template v-else>
          <ol class="step-list">
            <li v-for="(item, i) in steps" :key="item.id">
              <span class="step-index">{{ i + 1 }}</span>
              <select v-model="item.action" :aria-label="'第 ' + (i + 1) + ' 步操作'"
                @change="item.value = item.action === 'press' ? 'Enter' : ''">
                <option v-for="(label, action) in actions" :key="action" :value="action"
                  :disabled="action === 'screenshot' && item.action !== action && captures >= 3">{{ label }}</option>
              </select>
              <div class="step-fields">
                <span v-if="item.action === 'screenshot'">保存此时的页面截图</span>
                <input v-else v-model="item.selector" placeholder="定位器，如 #search" required maxlength="500"
                  spellcheck="false" autocomplete="off" :aria-label="'第 ' + (i + 1) + ' 步定位器'" />
                <input v-if="item.action === 'fill'" v-model="item.value" maxlength="2000" autocomplete="off"
                  placeholder="输入内容，留空可清除" :aria-label="'第 ' + (i + 1) + ' 步输入内容'" />
                <select v-if="item.action === 'press'" v-model="item.value" :aria-label="'第 ' + (i + 1) + ' 步按键'">
                  <option v-for="key in keys" :key="key">{{ key }}</option>
                </select>
              </div>
              <div class="step-tools">
                <button type="button" :disabled="i === 0" :aria-label="'上移第 ' + (i + 1) + ' 步'"
                  title="上移" @click="move(i, -1)">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 12 5-5 5 5" /></svg>
                </button>
                <button type="button" :disabled="i === steps.length - 1" :aria-label="'下移第 ' + (i + 1) + ' 步'"
                  title="下移" @click="move(i, 1)">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
                </button>
                <button type="button" :aria-label="'删除第 ' + (i + 1) + ' 步'" title="删除"
                  @click="steps.splice(i, 1)">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M8 5V3h4v2M5 5l1 12h8l1-12M8.5 8v6M11.5 8v6" /></svg>
                </button>
              </div>
            </li>
          </ol>
          <p class="analysis-detail">可用 CSS 选择器或 Playwright 文本定位器（如 text=搜索）。异步更新后可等待结果元素可见。</p>
        </template>

        <div class="capture-options">
          <span class="automation-label">截图范围</span>
          <label><input v-model="fullPage" type="radio" name="scope" :value="false" /> 可视区域</label>
          <label><input v-model="fullPage" type="radio" name="scope" :value="true" /> 整个页面</label>
        </div>
        <p class="analysis-detail">最后一步完成后自动截图，也可在流程中添加最多 3 个截图步骤。</p>
      </fieldset>
      <div class="automation-row run-bar">
        <div class="analysis-actions">
          <button type="submit" :disabled="busy">{{ busy ? "运行中…" : "运行并截图" }}</button>
          <span role="status">{{ status }}</span>
        </div>
        <button v-if="busy" type="button" @click="request?.abort()">取消任务</button>
      </div>
      <p v-if="error" class="analysis-error" role="alert">{{ error }}</p>
    </form>

    <section v-if="current" class="panel capture-results" aria-labelledby="capture-heading">
      <div class="automation-row">
        <h2 id="capture-heading" ref="heading" tabindex="-1">截图结果</h2>
        <div class="automation-links">
          <a :href="current.url" target="_blank" rel="noopener">查看原图</a>
          <a :href="current.url" :download="current.file">下载 PNG</a>
        </div>
      </div>
      <div v-if="results.length > 1" class="capture-tabs">
        <button v-for="(image, i) in results" :key="image.url" type="button" :aria-pressed="selected === i"
          @click="selected = i">{{ image.label }}</button>
      </div>
      <div class="capture-preview">
        <img :src="current.url" :alt="current.label" />
      </div>
    </section>
  </div>
</template>
