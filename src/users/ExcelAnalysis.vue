<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from "vue";
import { analyzeExcel, type ExcelAnalysisResult } from "./api";

const maxFileBytes = 10 * 1024 * 1024;
const file = ref<File | null>(null);
const question = ref("");
const busy = ref(false);
const error = ref("");
const result = ref<ExcelAnalysisResult | null>(null);
const resultHeading = ref<HTMLHeadingElement | null>(null);
let request: AbortController | undefined;

onBeforeUnmount(() => request?.abort());

function selectFile(event: Event) {
  const input = event.target as HTMLInputElement;
  file.value = input.files?.item(0) ?? null;
  error.value = "";
  result.value = null;
}

async function submit() {
  const selected = file.value;
  if (busy.value || !selected) return;

  if (!/\.(xlsx|xls)$/i.test(selected.name)) {
    error.value = "请选择 .xlsx 或 .xls 格式的文件。";
    return;
  }
  if (selected.size === 0 || selected.size > maxFileBytes) {
    error.value = selected.size === 0 ? "请选择一个非空的 Excel 文件。" : "文件大小不能超过 10 MB。";
    return;
  }

  result.value = null;
  error.value = "";
  busy.value = true;
  const controller = new AbortController();
  request = controller;
  try {
    result.value = await analyzeExcel(selected, question.value.trim(), controller.signal);
  } catch (cause) {
    if (!controller.signal.aborted) {
      error.value = cause instanceof Error ? cause.message : "分析失败，请稍后重试。";
    }
  } finally {
    request = undefined;
    busy.value = false;
  }

  if (result.value) {
    await nextTick();
    resultHeading.value?.focus();
  }
}
</script>

<template>
  <section id="excel-analysis" class="analysis-panel" aria-labelledby="analysis-title">
    <header>
      <h2 id="analysis-title">Excel AI 分析</h2>
      <p id="analysis-file-help" class="analysis-detail">支持 .xlsx 和 .xls，单个文件最大 10 MB。文件内容由本机 AI 分析。</p>
    </header>

    <form class="analysis-form" @submit.prevent="submit">
      <div class="analysis-field">
        <label for="analysis-file">Excel 文件</label>
        <input id="analysis-file" type="file" accept=".xlsx,.xls" required :disabled="busy"
          aria-describedby="analysis-file-help" @change="selectFile" />
      </div>
      <div class="analysis-field">
        <label for="analysis-question">分析问题（可选）</label>
        <textarea id="analysis-question" v-model="question" rows="2" maxlength="300" :disabled="busy"
          placeholder="例如，哪些月份的销售额变化最大？"></textarea>
      </div>
      <div class="analysis-actions">
        <button type="submit" :disabled="busy">{{ busy ? "分析中…" : "上传并分析" }}</button>
        <span role="status">{{ busy ? "正在读取工作簿并生成分析，请稍候。" : "" }}</span>
      </div>
    </form>

    <p v-if="error" class="analysis-error" role="alert">{{ error }}</p>

    <div v-if="result" class="analysis-result" aria-labelledby="analysis-result-title">
      <h3 id="analysis-result-title" ref="resultHeading" tabindex="-1">分析结果</h3>
      <p class="analysis-detail">{{ file?.name }} · 已分析 {{ result.sheetsAnalyzed }} / {{ result.sheetCount }} 个工作表</p>
      <p v-if="result.limited" class="analysis-detail">部分数据仅以样例或列统计呈现，或超出了读取范围。</p>
      <p v-if="result.outputLimited" class="analysis-detail">分析达到输出长度上限。可以缩小问题范围后重试。</p>
      <div class="analysis-report">{{ result.analysis }}</div>
    </div>
  </section>
</template>
