(() => {
  const sop = 'https://ph1bo.github.io/DigiSOP-Releases/assets/ui-studio-';
  const products = {
    platform: {
      role: '视觉工程师 · 质量负责人',
      title: '训练检测模型，跟踪产线质量',
      link: '#packs', action: '查看平台端资源',
      stages: [
        {name:'样本标注', text:'标出工件类别和需要检测的区域。', src:'annotate.webp'},
        {name:'训练与评测', text:'检查模型漏检或误判了哪些工件。', src:'train.webp'},
        {name:'质量看板', text:'查看良品率和缺陷分布，找出常见问题。', src:'quality.webp'}
      ]
    },
    inspection: {
      role: '设备工程师 · 质检人员',
      title: '逐件检测，现场复核异常',
      link: '#inspect', action: '查看应用版本',
      initial: 1,
      stages: [
        {name:'流程配置', text:'设置采图、检测和信号输出顺序。', src:'flow.webp'},
        {name:'现场检测', text:'检出污渍时，红框标出位置，红灯亮起。', src:'station-fail.jpg',
          alt:'异常工件右上方的污渍被红框标出，工位红灯亮起',
          alternate:{text:'工件检测合格，工位绿灯亮起。', src:'station-pass.jpg', alt:'合格工件与亮起的工位绿灯'}},
        {name:'人工复核', text:'放大疑似缺陷，核实检测结果。', src:'review.webp'}
      ]
    },
    station: {
      role: '工艺工程师 · 工位操作员',
      title: '核对装配步骤，及时提醒差错',
      link: '#sop', action: '获取智能工位应用',
      stages: [
        {name:'设置步骤', text:'框选操作区域，设置检查顺序。', src:sop+'weigh.webp'},
        {name:'声光提醒', text:'漏做或顺序出错时，发出声光提示。', src:sop+'alarm.webp'},
        {name:'作业追溯', text:'回看每一步的画面和检查结果。', src:sop+'dryrun.webp'}
      ]
    }
  };
  const section = document.querySelector('#products');
  const get = selector => section.querySelector(selector);
  const choices = [...section.querySelectorAll('[data-product]')];
  const dialog = get('dialog');
  const media = get('.media-view');
  const steps = get('.steps');
  const swap = get('.swap');
  let active, selected;

  function showFrame(item, alternate = false) {
    const frame = alternate ? item.alternate : item;
    const img = new Image();
    img.alt = frame.alt || item.name + '界面';
    const preview = document.createElement('button');
    preview.type = 'button';
    preview.setAttribute('aria-haspopup', 'dialog');
    preview.setAttribute('aria-label', '查看' + item.name + '大图');
    preview.append(img);
    img.onerror = () => {
      if (!img.isConnected) return;
      const link = document.createElement('a');
      link.href = active === 'station' ? 'https://ph1bo.github.io/DigiSOP-Releases/#software-ui-title' : frame.src;
      link.textContent = '打开原始界面 ↗';
      media.replaceChildren(link);
    };
    img.src = frame.src;
    media.replaceChildren(preview);
    get('.caption').textContent = frame.text;
    swap.hidden = !item.alternate;
    if (item.alternate) {
      swap.textContent = alternate ? '查看异常样本' : '查看合格样本';
      swap.onclick = () => showFrame(item, !alternate);
    }
    preview.onclick = () => {
      const enlarged = dialog.querySelector('img');
      enlarged.src = img.src;
      enlarged.alt = img.alt;
      dialog.showModal();
    };
  }

  function stage(index) {
    selected = index;
    [...steps.children].forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    showFrame(products[active].stages[index]);
  }

  function choose(id) {
    active = id;
    const product = products[id];
    choices.forEach(button => button.setAttribute('aria-pressed', button.dataset.product === id));
    get('.role').textContent = product.role;
    get('.product-heading').textContent = product.title;
    const action = get('.product-action');
    action.href = product.link;
    action.textContent = product.action + ' →';
    steps.replaceChildren();
    product.stages.forEach(({name}, i) => {
      const button = document.createElement('button');
      button.textContent = name;
      button.onclick = () => { if (selected !== i) stage(i); };
      steps.append(button);
    });
    stage(product.initial ?? 0);
  }

  dialog.onclick = event => { if (event.target === dialog || event.target.closest('button')) dialog.close(); };
  choices.forEach(button => button.onclick = () => { if (active !== button.dataset.product) choose(button.dataset.product); });
  function openInspection() {
    if (location.hash !== '#inspection-product') return;
    choose('inspection');
    section.scrollIntoView();
  }
  document.querySelectorAll('a[href="#inspection-product"]').forEach(link => link.addEventListener('click', openInspection));
  window.addEventListener('hashchange', openInspection);
  if (location.hash === '#inspection-product') openInspection();
  else choose('platform');
})();
