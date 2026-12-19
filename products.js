(() => {
  const sop = 'https://ph1bo.github.io/DigiSOP-Releases/assets/ui-studio-';
  const products = {
    platform: {
      role: '视觉工程师 · 质量负责人',
      title: '从标注样本到跟踪产线质量',
      link: '#packs', action: '查看平台端资源',
      stages: [
        ['标注工作台', '给照片里的工件分类、画框，标出需要识别的区域。把标注好的样本整理成训练数据。', 'annotate.webp'],
        ['模型训练与评测', '查看训练进度，对比验证集上的误检和漏检。根据结果补充样本，判断模型是否适合上线。', 'train.webp'],
        ['质量运营看板', '按项目和时间查看检测量、良品率和缺陷分布。发现异常后，回到检测记录中查找原因。', 'quality.webp']
      ]
    },
    inspection: {
      role: '设备工程师 · 质检人员',
      title: '在工位上发现并复核缺陷',
      link: '#inspect', action: '查看应用版本',
      stages: [
        ['现场检测演示', '观察相机采图和信号灯联动。合格时绿灯亮起，检出污渍时画面标出位置，红灯提示异常。', 'inspect-demo.mp4'],
        ['配置检测流程', '在工程视图中连接相机，安排图像采集、目标识别、模型推理和信号输出的先后顺序。', 'flow.webp'],
        ['查看生产结果', '对照原图和检测结果，查看每件产品的判定。结合良品率、检测节拍和缺陷统计了解产线状态。', 'production.webp'],
        ['人工质量复核', '从不合格记录中选择工件，放大查看标记区域。质检员可确认判定正确，或记录误判、漏判。', 'review.webp']
      ]
    },
    station: {
      role: '工艺工程师 · 工位操作员',
      title: '把作业顺序变成工位检查步骤',
      link: '#sop', action: '获取智能工位应用',
      stages: [
        ['设置检查步骤', '在相机画面上框选操作区域，按作业顺序设置触发条件和检查步骤，用当前画面测试。', sop+'weigh.webp'],
        ['设置声光提醒', '为正常完成、漏做和顺序错误设置不同的提示规则，联动工位信号灯，提醒操作员及时纠正。', sop+'alarm.webp'],
        ['试运行与追溯', '用草稿试跑一遍，检查每一步是否按预期触发。回看逐件判定和对应画面，再调整并发布作业配方。', sop+'dryrun.webp']
      ]
    }
  };
  const section=document.querySelector('#products');
  const get=selector=>section.querySelector(selector);
  const choices=[...section.querySelectorAll('[data-product]')];
  const dialog=get('dialog');
  const media=get('.media-view');
  let active, selected;
  function stage(index) {
    selected=index;
    const [name, description, src]=products[active].stages[index];
    const isVideo=src.endsWith('.mp4');
    const el=document.createElement(isVideo?'video':'img');
    if(isVideo) {
      el.controls=true;
      el.playsInline=true;
      el.preload='metadata';
      el.poster='inspection-poster.webp';
      el.setAttribute('aria-label',description);
    } else {
      el.alt=name+'界面';
      el.decoding='auto';
      el.onerror=()=>{
        if (!el.isConnected) return;
        const link=document.createElement('a');
        link.href=active==='station'?'https://ph1bo.github.io/DigiSOP-Releases/#software-ui-title':src;
        link.textContent='打开原始界面 ↗';
        media.replaceChildren(link);
      };
      el.addEventListener('click',()=>get('.zoom').click());
    }
    el.src=src;
    media.replaceChildren(el);
    get('.zoom').hidden=isVideo;
    get('.caption').textContent=isVideo?'工位实拍 · 约 16 秒 · 无声片段':name+' · 界面示例';
    [...get('.steps').children].forEach((item,i)=>{
      item.setAttribute('aria-pressed',i===index);
    });
  }
  function choose(id) {
    active=id;
    const product=products[id];
    choices.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.product===id));
    get('.role').textContent=product.role;
    get('.product-heading').textContent=product.title;
    const action=get('.product-action');
    action.href=product.link;
    action.textContent=product.action+' →';
    const steps=get('.steps');
    steps.replaceChildren();
    product.stages.forEach(([name,desc],i)=>{
      const button=document.createElement('button');
      button.innerHTML='<b>'+name+'</b><span>'+desc+'</span>';
      button.onclick=()=>{
        if(selected!==i) stage(i);
        if (matchMedia('(max-width:760px)').matches && media.getBoundingClientRect().top < 100) {
          media.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
      };
      steps.append(button);
    });
    stage(0);
  }
  get('.zoom').onclick=()=>{
    const [name,,src]=products[active].stages[selected];
    dialog.querySelector('img').src=src;
    dialog.querySelector('img').alt=name+'界面大图';
    dialog.showModal();
  };
  dialog.onclick=event=>{if(event.target===dialog || event.target.closest('button')) dialog.close()};
  choices.forEach(button=>button.onclick=()=>{if(active!==button.dataset.product)choose(button.dataset.product)});
  function openInspection(){
    if(location.hash==='#inspection-product'){
      choose('inspection');
      section.scrollIntoView();
    }
  }
  document.querySelector('a[href="#inspection-product"]').addEventListener('click',openInspection);
  window.addEventListener('hashchange',openInspection);
  choose('platform');
  openInspection();
})();
