// 色スタイルの更新を行うメイン関数
figma.showUI(__html__);

async function updateColorStyles() {
  try {
    // すべてのローカルスタイルを非同期APIで取得
    const styles = await figma.getLocalPaintStylesAsync();
    const stylesByName = new Map(styles.map(s => [s.name, s]));

    // 参照スタイルが見つからなかった場合のエラーリスト
    const missingStyles: string[] = [];

    // 処理順序を明確に定義
    const updates: Array<() => void> = [
      // 1. 基本スタイルの更新
      () => updateStyleFromReference(stylesByName, 'M3/sys/light/outline', 'M3/ref/neutral/neutral90', missingStyles),
      () => updateStyleFromReference(stylesByName, 'M3/sys/light/surface-variant', 'M3/ref/neutral-variant/neutral-variant95', missingStyles),
      
      // 2. surface-container-highestはsurfaceとprimaryを5%でブレンド（ボトムナビゲーション背景用）
      () => blendOverSurface(stylesByName, 'M3/sys/light/surface-container-highest', 'M3/sys/light/surface', 'M3/sys/light/primary', 0.05, missingStyles),
      
      // 3. サーフェススタイルの更新
      () => updateSurfaceStyle(stylesByName, 'M3/surfaces/light/surface1', 'M3/sys/light/primary', 'M3/sys/light/surface', 0.05, missingStyles),
      () => updateSurfaceStyle(stylesByName, 'M3/surfaces/light/surface2', 'M3/sys/light/primary', 'M3/sys/light/surface', 0.08, missingStyles),
      () => updateSurfaceStyle(stylesByName, 'M3/surfaces/light/surface3', 'M3/sys/light/primary', 'M3/sys/light/surface', 0.11, missingStyles),
      () => updateSurfaceStyle(stylesByName, 'M3/surfaces/light/surface4', 'M3/sys/light/primary', 'M3/sys/light/surface', 0.12, missingStyles),
      () => updateSurfaceStyle(stylesByName, 'M3/surfaces/light/surface5', 'M3/sys/light/primary', 'M3/sys/light/surface', 0.14, missingStyles),
    ];

    // 順番に処理を実行
    for (const update of updates) {
      update();
    }

    // 結果を通知
    if (missingStyles.length > 0) {
      const message = `更新完了（${missingStyles.length}件スキップ）\n見つからなかったスタイル:\n${missingStyles.join('\n')}`;
      figma.notify(message, { timeout: 5000 });
      console.warn('見つからなかったスタイル:', missingStyles);
    } else {
      figma.notify('色スタイルの更新が完了しました！');
    }
    
    figma.closePlugin();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('エラーが発生しました:', error);
    figma.closePlugin(`エラー: ${message}`);
  }
}

// 参照スタイルの値で対象スタイルを更新する関数
function updateStyleFromReference(
  stylesByName: Map<string, PaintStyle>,
  targetStyleName: string,
  referenceStyleName: string,
  missingStyles: string[]
) {
  const targetStyle = stylesByName.get(targetStyleName);
  const referenceStyle = stylesByName.get(referenceStyleName);
  
  if (!targetStyle) {
    console.error(`対象スタイル ${targetStyleName} が見つかりません`);
    missingStyles.push(targetStyleName);
    return;
  }
  
  if (!referenceStyle) {
    console.error(`参照スタイル ${referenceStyleName} が見つかりません`);
    missingStyles.push(referenceStyleName);
    return;
  }

  const referencePaint = referenceStyle.paints[0];
  if (!referencePaint) {
    console.error(`参照スタイル ${referenceStyleName} にペイントが設定されていません`);
    missingStyles.push(referenceStyleName);
    return;
  }

  targetStyle.paints = [{ ...referencePaint }];
}

// primaryをsurfaceの上にブレンドして単一の色を作成する関数
function blendOverSurface(
  stylesByName: Map<string, PaintStyle>,
  targetStyleName: string,
  surfaceStyleName: string,
  primaryStyleName: string,
  alpha: number,
  missingStyles: string[]
) {
  const targetStyle = stylesByName.get(targetStyleName);
  const surfaceStyle = stylesByName.get(surfaceStyleName);
  const primaryStyle = stylesByName.get(primaryStyleName);
  
  if (!targetStyle) {
    console.error(`対象スタイル ${targetStyleName} が見つかりません`);
    missingStyles.push(targetStyleName);
    return;
  }
  
  if (!surfaceStyle || !primaryStyle) {
    console.error('必要なスタイルが見つかりません');
    if (!surfaceStyle) missingStyles.push(surfaceStyleName);
    if (!primaryStyle) missingStyles.push(primaryStyleName);
    return;
  }

  const surfacePaint = surfaceStyle.paints[0];
  const primaryPaint = primaryStyle.paints[0];
  
  if (!surfacePaint || !primaryPaint) {
    console.error('必要なスタイルにペイントが設定されていません');
    return;
  }

  if (surfacePaint.type !== 'SOLID' || primaryPaint.type !== 'SOLID') {
    console.error('ブレンドには単色ペイントが必要です');
    return;
  }

  // RGBブレンド: result = surface * (1 - alpha) + primary * alpha
  const blendedColor: RGB = {
    r: surfacePaint.color.r * (1 - alpha) + primaryPaint.color.r * alpha,
    g: surfacePaint.color.g * (1 - alpha) + primaryPaint.color.g * alpha,
    b: surfacePaint.color.b * (1 - alpha) + primaryPaint.color.b * alpha,
  };

  // 単一のSolidPaintとして設定（不透明度1）
  const blendedPaint: SolidPaint = {
    type: 'SOLID',
    color: blendedColor,
    opacity: 1
  };

  targetStyle.paints = [blendedPaint];
}

// サーフェススタイルを更新する関数
function updateSurfaceStyle(
  stylesByName: Map<string, PaintStyle>,
  targetStyleName: string,
  primaryStyleName: string,
  surfaceStyleName: string,
  opacity: number,
  missingStyles: string[]
) {
  const targetStyle = stylesByName.get(targetStyleName);
  const primaryStyle = stylesByName.get(primaryStyleName);
  const surfaceStyle = stylesByName.get(surfaceStyleName);
  
  if (!targetStyle) {
    console.error(`対象スタイル ${targetStyleName} が見つかりません`);
    missingStyles.push(targetStyleName);
    return;
  }
  
  if (!primaryStyle || !surfaceStyle) {
    console.error('必要なスタイルが見つかりません');
    if (!primaryStyle) missingStyles.push(primaryStyleName);
    if (!surfaceStyle) missingStyles.push(surfaceStyleName);
    return;
  }

  const primaryPaint = primaryStyle.paints[0];
  const surfacePaint = surfaceStyle.paints[0];
  
  if (!primaryPaint || !surfacePaint) {
    console.error('必要なスタイルにペイントが設定されていません');
    return;
  }

  if (primaryPaint.type !== 'SOLID') {
    console.error(`${primaryStyleName} は単色ではありません`);
    return;
  }

  // 単色ペイントとして透明度を設定
  const primaryPaintWithOpacity: SolidPaint = {
    ...primaryPaint,
    opacity: opacity
  };

  // surfaceを下層（index 0）、primaryを上層（index 1）に配置
  targetStyle.paints = [{ ...surfacePaint }, primaryPaintWithOpacity];
}

// プラグインの実行
updateColorStyles();