// Engineered downstream readout, separate from fixed neural dynamics and the
// original scent decoder. No sensory image, object, pose, distance or label input.
export const AVOIDANCE = Object.freeze({ema:.3,onset:.02,full:.16,engage:.25,release:.1,maxTurn:.7});
export class AvoidanceDecoder {
  constructor(){this.reset();}
  reset(){this.left=0;this.right=0;this.direction=0;}
  update(command,response,enabled=false) {
    const {ema,onset,full,engage,release,maxTurn}=AVOIDANCE;
    for(const side of ['left','right'])this[side]+=ema*((Number.isFinite(response[side])?Math.max(0,response[side]):0)-this[side]);
    const sum=this.left+this.right,risk=Math.max(0,Math.min(1,(sum-onset)/(full-onset)));
    const contrast=(this.right-this.left)/Math.max(.02,sum);
    if(!enabled||risk<release)this.direction=0;
    // Retain a chosen side through an encounter; near symmetry chooses right.
    // This is a documented engineering tie-break, not a biological lateral bias.
    if(enabled&&!this.direction&&risk>=engage)this.direction=Math.abs(contrast)>.1?Math.sign(contrast):-1;
    const turn=this.direction||Math.tanh(4*contrast);
    return {command:enabled?{forward:command.forward*(1-risk),turn:Math.max(-maxTurn,Math.min(maxTurn,command.turn*(1-risk)+maxTurn*turn*risk))}:{...command},
      avoidance:{enabled,risk,left:this.left,right:this.right,direction:this.direction,baseCommand:{...command}}};
  }
}
