import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isInCampus } from './campusBounds';

describe('isInCampus', () => {
  it('校內建物都在範圍內', () => {
    assert.equal(isInCampus(25.14969, 121.77573), true); // 校園中心
    assert.equal(isInCampus(25.15012, 121.78004), true); // 學生活動中心
    assert.equal(isInCampus(25.1501, 121.78278), true); // 河工二館
    assert.equal(isInCampus(25.14954, 121.77309), true); // 綜合一館
  });

  it('凸包外但在放寬距離內仍算校內', () => {
    // 南側邊緣（第二宿舍）再往南約 40 公尺
    assert.equal(isInCampus(25.14792, 121.77557), true);
  });

  it('校外的位置不算', () => {
    assert.equal(isInCampus(25.1283, 121.7392), false); // 基隆火車站一帶
    assert.equal(isInCampus(25.04776, 121.51706), false); // 台北車站
    assert.equal(isInCampus(25.1456, 121.7756), false); // 校園南方約 450 公尺
  });

  it('不是數字時回傳 false', () => {
    assert.equal(isInCampus(Number.NaN, 121.776), false);
  });
});
