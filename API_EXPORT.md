# 导出接口文档 (API Documentation for Export)

该文档描述了系统中用于导出 PDF 合集及单篇知识点的相关接口。**系统强制仅以 PDF 格式导出，不再支持 HTML 降级导出。**

## 1. 导出单篇知识点为 PDF

- **URL:** `/api/export/pdf`
- **Method:** `POST`
- **Content-Type:** `application/json`

### 请求参数

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `uuid` | string | 是 | 知识点的唯一标识符 |

### 响应说明

- **成功:** 返回 PDF 文件的二进制数据流，`Content-Type: application/pdf`，并通过 `Content-Disposition` 触发附件下载。
- **失败:** 返回 JSON 格式错误信息，`Content-Type: application/json`，状态码为 `400`、`404` 或 `500`。

#### 失败响应示例 (500 Internal Server Error)

```json
{
  "success": false,
  "error": "PDF导出失败: PDF生成引擎(Puppeteer)或依赖库不可用: [具体原因]"
}
```

---

## 2. 导出分类合集为 PDF

- **URL:** `/api/export/category`
- **Method:** `POST`
- **Content-Type:** `application/json`

### 请求参数

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `category` | string | 是 | 需要导出的分类名称 |

### 响应说明

- **成功:** 返回完整的分类合集 PDF 文件的二进制数据流，包含封面页、生成的目录以及按顺序排列的所有知识点内容，`Content-Type: application/pdf`。
- **失败:** 返回 JSON 格式错误信息，系统不会回退生成 HTML 文件。状态码为 `400`、`404` 或 `500`。

#### 失败响应示例 (500 Internal Server Error)

```json
{
  "success": false,
  "error": "PDF导出失败: KaTeX CSS资源缺失，模板文件不完整"
}
```

---

## 注意事项

1. **废弃字段/格式:** `text/html` 格式的备用下载已完全移除。如导出功能调用失败，调用方必须捕获 JSON 格式的错误并进行 UI 提示。
2. **前置校验:** PDF 生成过程中包含前置检查项，如字体依赖、`Puppeteer` 实例启动状态以及 `KaTeX` 样式文件是否就绪。如环境受损或不完整，将抛出明确的 JSON 错误信息。
