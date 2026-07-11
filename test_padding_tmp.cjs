const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto('http://localhost:5175/');
  await page.click('button:has-text("Sign In")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("Pre-Exam")');
  await page.click('text=Timetable');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'C:/Users/avata/AppData/Local/Temp/claude/c--Users-avata-OneDrive-Desktop-aicas-exam/413928e9-44ca-45fb-9e28-241d960efa53/scratchpad/react_timetable_check.png', fullPage: true });

  // Check computed styles of table cells
  const info = await page.evaluate(() => {
    const table = document.querySelector('table');
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    const firstTh = table.querySelector('th');
    const firstTd = table.querySelector('tbody tr td');
    const thStyle = getComputedStyle(firstTh);
    const tdStyle = getComputedStyle(firstTd);
    return {
      hasThead: !!thead,
      hasTbody: !!tbody,
      thPadding: thStyle.padding,
      tdPadding: tdStyle.padding,
      tdVerticalAlign: tdStyle.verticalAlign,
      thVerticalAlign: thStyle.verticalAlign,
      tableBorderCollapse: getComputedStyle(table).borderCollapse,
      firstRowOuterHTML: table.querySelector('tbody tr') ? table.querySelector('tbody tr').outerHTML.slice(0,500) : null,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();
