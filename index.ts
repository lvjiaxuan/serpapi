import { getJson } from "serpapi";
import * as ExcelJS from 'exceljs';
import { Presets, SingleBar } from 'cli-progress'
import fs from 'node:fs';
import path from 'node:path';

type OrganicResults = {
  position: number;
  link: `https://${string}`,
}[]

type Config = {
  apiKey: string;
  site: string;
  retryTimes: number;
}

async function fetchOrganicResults(keyword: string, params: Record<string, string>, config: Config) {
  
  const main = async (start = 0) => {
    await Bun.sleep(100)
  
    const res =  await getJson({
      q: keyword,
      start,
      // num: 10, Sorry, Google Search limits the amount of results the num parameter will return to ~8 for the first page and 10 for further pages.
      api_key: config.apiKey,
      ...params
    });
  
    return res["organic_results"] as OrganicResults
  }

  let organicResults = await main()

  let reTryTimes = +config.retryTimes || 1
  while(--reTryTimes > 0 && !organicResults.find(i => i.link.includes(config.site))) {
    organicResults = [ ...organicResults, ...(await main(organicResults.length)) ].map((i, idx) => {
      i.position = idx + 1
      return i
    })
  }

  return organicResults
}

function resolveToExcel (keyword: string, organicResults: OrganicResults, host: string) {
  // const originRes = organicResults.filter(i => i.link.includes(origin))
  const topRow = organicResults.find(i => i.link.includes(host))
  return {
      keyword,
      rank: topRow?.position ?? '',
      url: topRow?.link ?? '该关键词排名不在前' + organicResults.length,
    }
}

async function readKeywords(path = './keywords.txt') {
  let keywords = (await Bun.file(path).text()).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  keywords = [ ...new Set(keywords) ];
  if(keywords.length === 0) {
    throw new Error('No keywords found');
  }
  console.log('本次查询关键词数量（已去重）：', keywords.length)
  console.log()
  return keywords;
}

export async function resolveReadme() {

  const text = (await Bun.file('./readme.txt').text()).trim();

  const matchParams = text.match(/\{params start\}([\s\S]*?)\{params end\}/)
  const params = JSON.parse(matchParams?.[1]?.trim() ?? '{}') as Record<string, string>
  
  const matchConfig = text.match(/\{config start\}([\s\S]*?)\{config end\}/)
  const config = JSON.parse(matchConfig?.[1]?.trim() ?? '{}') as Config

  if(!config.apiKey) {
    throw new Error('Please set your apiKey in readme.txt')
  }

  if(!config.site) {
    throw new Error('Please set your site in readme.txt')
  }

  return {
    params,
    config,
  }

}

main()
async function main() {
  const workbook = new ExcelJS.Workbook();

  const bar = new SingleBar({
    clearOnComplete: false,
    hideCursor: true,
    linewrap: false,
    format: `{bar} {value}/{total} 已用时：{duration}s`,
  }, Presets.shades_classic);

  try {

    const { params, config }  = await resolveReadme()

    const keywords = await readKeywords()

    const sheet = workbook.addWorksheet('Sheet1');
    sheet.columns = [
      { header: 'keyword', key: 'keyword', width: 20 },
      { header: 'rank', key: 'rank', width: 5 },
      { header: 'url', key: 'url', width: 100 },
    ];

    console.log()
    bar.start(keywords.length, 0);

    const promises = keywords.map(async keyword => {
      try {
        const organicResults = await fetchOrganicResults(keyword, params, config)

        if(Array.isArray(organicResults)) {
          const row = resolveToExcel(keyword, organicResults, config.site)
          sheet.addRow(row)
        } else {
          sheet.addRow({
            keyword,
            rank: -1,
            url: JSON.stringify(organicResults)
          })
        }
      } catch (error: unknown) {
        sheet.addRow({
          keyword,
          rank: -1,
          url: (error as Error).toString().replaceAll(/\r\n/g, '')
        })
      }

      bar.increment();
    })
  
    await Promise.all(promises)

    const now = new Date;
    ensureDir(path.resolve(`./${config.site}`));
    await workbook.xlsx.writeFile(`./${config.site}/${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${Date.now()}.xlsx`);
  } catch (error: unknown) {
    console.error('log on main：\n', error)
  } finally{
    bar.stop()
  }

  console.log('\n查询完成，结果文件已生成，建议清空 keywords.txt 文件，避免误操作浪费额度。')
  console.log('\n按 ctrl + c 退出...')
  await new Promise(resolve => process.stdin.once('data', resolve));
}


function ensureDir(dirPath: string): void {
	if (fs.existsSync(dirPath)) {
		return;
	}
	ensureDir(path.dirname(dirPath));
	fs.mkdirSync(dirPath);
}
