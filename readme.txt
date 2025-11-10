# keywords 获取

1. GSC 平台导出
2. 将要查询的 keywords 复制到 keywords.txt 文件

# serpapi 查询参数

参考地址：https://serpapi.com/search-api

{params start}
{
  "engine": "google",
  "hl": "en",
  "gl": "us"
}
{params end}

# 配置项说明

1. apiKey：必填，获取 https://serpapi.com
2. site：必填，关键词匹配的网站，如 hiliting.com
3. retryTimes: 选填，最多查多少页。Google 第一页返回约 8 个搜索结果，若第一页没找到结果（次数仍会被消费），可继续在搜索下一页。

{config start}
{
  "apiKey": "623cfb694650ef0f17d063184693e5e7780709e22413a4bc1efff61647569e62",
  "site": "hiliting.com",
  "retryTimes": 3
}
{config end}