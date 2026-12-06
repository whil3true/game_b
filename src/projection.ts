import * as T from 'three';

export const plateWidth=104,plateHeight=78;
export const plateAim=new T.Vector3(0,0,-6);
export const direction=new T.Vector3(8.4,16.3,13.4).normalize();
export const plateEye=plateAim.clone().addScaledVector(direction,72);
export function plateCamera(){
  const c=new T.OrthographicCamera(-plateWidth/2,plateWidth/2,plateHeight/2,-plateHeight/2,.1,160);
  c.position.copy(plateEye);c.lookAt(plateAim);c.updateMatrixWorld();return c;
}
