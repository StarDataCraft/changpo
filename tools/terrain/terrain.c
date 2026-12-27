// 生成一段左右可以无缝衔接的山脉：脊状噪声搭骨架，水滴侵蚀刻出沟谷，再从正前方投影成可以重新打光的底图。
// 用法: terrain out.bin seed style(0主山 1远山) W H
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static int NX=2048,NY=720; static float *h; static unsigned S;
#define HH(x,y) h[(y)*NX+(((x)%NX+NX)%NX)]
static unsigned rs; static float rf(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs&0xffffff)/16777216.f;}
static unsigned hash(int x,int y,int s){unsigned a=x*374761393u+y*668265263u+s*2246822519u+S*3266489917u;a=(a^(a>>13))*1274126177u;return a^(a>>16);}
static float gn(float x,float y,int px,int s){int xi=floorf(x),yi=floorf(y);float fx=x-xi,fy=y-yi;float r=0;float u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);float g[4];for(int k=0;k<4;k++){int cx=xi+(k&1),cy=yi+(k>>1);int wx=((cx%px)+px)%px;float a=hash(wx,cy,s)*(6.2831853f/4294967296.f);g[k]=cosf(a)*(x-cx)+sinf(a)*(y-cy);}
 float a=g[0]+(g[1]-g[0])*u,b=g[2]+(g[3]-g[2])*u;r=a+(b-a)*v;return r*1.5f;}
static float fbm(float x,float y,int p,int o,int s){float a=.5,r=0;for(int i=0;i<o;i++){r+=a*gn(x,y,p,s+i);x*=2;y*=2;p*=2;a*=.5;}return r;}
static float ridged(float x,float y,int p,int o,int s){float a=.5,r=0,w=1;for(int i=0;i<o;i++){float n=1-fabsf(gn(x,y,p,s+i));n*=n;n*=w;w=n*1.8f;if(w>1)w=1;r+=a*n;x*=2;y*=2;p*=2;a*=.5;}return r;}
typedef struct{float x,y,hgt,rx,ry,sk;}Peak;
int main(int c,char**v){S=atoi(v[2]);int style=atoi(v[3]);int W=atoi(v[4]),H=atoi(v[5]);rs=S*7919+17;h=calloc(NX*NY,4);
 Peak pk[40];int n=0;
 if(style==0){Peak a[]={{.30,.44,1.0,.135,.36,.3},{.175,.56,.55,.10,.3,-.3},{.425,.55,.52,.10,.3,.3},{.575,.47,.80,.125,.34,-.35},{.70,.58,.46,.09,.28,.2},{.82,.46,.72,.12,.34,.3},{.95,.55,.50,.11,.3,-.2},{.06,.5,.60,.11,.3,.2}};n=8;memcpy(pk,a,sizeof a);}
 else{for(n=0;n<11;n++){pk[n]=(Peak){(n+.15f+rf()*.7f)/11.f,.35f+rf()*.3f,.40f+.5f*rf()*rf()+.1f*rf(),.07f+.05f*rf(),.32f,rf()*.6f-.3f};}}
 for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){float u=(float)x/NX,w=(float)y/NY;float wx=u+.012f*fbm(u*12,w*5,12,3,90)*2,wy=w+.05f*fbm(u*10,w*5,10,3,95)*2;
  float base=0,sum=0;for(int i=0;i<n;i++){float dx=wx-pk[i].x;dx-=roundf(dx);float dy=wy-pk[i].y;dx+=pk[i].sk*.06f*dy;float ax=fabsf(dx)/pk[i].rx,ay=fabsf(dy)/pk[i].ry;float d=powf(powf(ax,1.35f)+powf(ay,1.35f),1/1.35f);float q=pk[i].hgt*(1/(1+d*1.35f)-.17f)*1.2f;if(q>base){sum=base;base=q;}else if(q>sum)sum=q;}
  base+=.22f*sum; float r=ridged(wx*9,wy*3.3f,9,6,10); float env=.22f+base;
  float z=base*.86f+ (r-.42f)*.62f*env + .05f*fbm(u*40,w*14,40,4,50)*env; float fr=w<.12f?w/.12f:1; z*=.55f+.45f*fr; HH(x,y)=z*(style?150:205);}
 // 水滴侵蚀
 int R=3,drops=style?500000:1100000;for(int d=0;d<drops;d++){float px=rf()*NX,py=1+rf()*(NY-3),dx=0,dy=0,sp=1,wat=1,sed=0;for(int k=0;k<64;k++){int xi=floorf(px),yi=py;if(yi<1||yi>=NY-2)break;float fx=px-xi,fy=py-yi;float a=HH(xi,yi),b=HH(xi+1,yi),e=HH(xi,yi+1),f=HH(xi+1,yi+1);float gx=(b-a)*(1-fy)+(f-e)*fy,gy=(e-a)*(1-fx)+(f-b)*fx;float h0=a*(1-fx)*(1-fy)+b*fx*(1-fy)+e*(1-fx)*fy+f*fx*fy;dx=dx*.08f-gx*.92f;dy=dy*.08f-gy*.92f;float l=sqrtf(dx*dx+dy*dy);if(l<1e-6)break;dx/=l;dy/=l;px+=dx;py+=dy;int xj=floorf(px),yj=py;if(yj<1||yj>=NY-2)break;float gx2=px-xj,gy2=py-yj;float h1=HH(xj,yj)*(1-gx2)*(1-gy2)+HH(xj+1,yj)*gx2*(1-gy2)+HH(xj,yj+1)*(1-gx2)*gy2+HH(xj+1,yj+1)*gx2*gy2;float dh=h1-h0;float cap=fmaxf(-dh,.01f)*sp*wat*3.2f;if(sed>cap||dh>0){float dep=dh>0?fminf(dh,sed):(sed-cap)*.25f;sed-=dep;HH(xi,yi)+=dep*(1-fx)*(1-fy);HH(xi+1,yi)+=dep*fx*(1-fy);HH(xi,yi+1)+=dep*(1-fx)*fy;HH(xi+1,yi+1)+=dep*fx*fy;}else{float er=fminf((cap-sed)*.28f,-dh);float tw=0;static float ww[81];int q=0;for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++,q++){float t=R-sqrtf(i*i+j*j);ww[q]=t>0?t:0;tw+=ww[q];}q=0;for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++,q++){int yy=yi+j;if(yy<0||yy>=NY||ww[q]==0)continue;HH(xi+i,yy)-=er*ww[q]/tw;}sed+=er;}sp=sqrtf(fmaxf(0,sp*sp-dh*2.f));if(sp>6)sp=6;wat*=.985f;}}
 {float*n2=malloc(4*NX*NY);float T=style?.95f:1.12f;for(int it=0;it<70;it++){memcpy(n2,h,4*NX*NY);for(int y=1;y<NY-1;y++)for(int x=0;x<NX;x++){float z=HH(x,y);int bx=0,by=0;float m=0;for(int q=0;q<8;q++){static int ox[]={1,-1,0,0,1,1,-1,-1},oy[]={0,0,1,-1,1,-1,1,-1};float d=(z-HH(x+ox[q],y+oy[q]))/(q<4?1:1.4142f);if(d>m){m=d;bx=ox[q];by=oy[q];}}if(m>T){float a=(m-T)*.32f;n2[y*NX+x]-=a;n2[(y+by)*NX+((x+bx+NX)%NX)]+=a;}}memcpy(h,n2,4*NX*NY);}free(n2);}
 float*hs=malloc(4*NX*NY);{float sg=style?1.8f:2.6f;int K=8;float w[17],s=0;for(int i=-K;i<=K;i++){w[i+K]=expf(-i*i/(2*sg*sg));s+=w[i+K];}float*tmp=malloc(4*NX*NY);for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){float a=0;for(int i=-K;i<=K;i++)a+=w[i+K]*HH(x+i,y);tmp[y*NX+x]=a/s;}for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){float a=0;for(int i=-K;i<=K;i++){int yy=y+i;yy=yy<0?0:yy>=NY?NY-1:yy;a+=w[i+K]*tmp[yy*NX+x];}hs[y*NX+x]=a/s;}free(tmp);}
#define HS(x,y) hs[(y)*NX+(((x)%NX+NX)%NX)]
 // 投影：正前方，微微俯视。y=0 最近
 float mx=0;for(int i=0;i<NX*NY;i++)if(h[i]>mx)mx=h[i];float tilt=.16f;float top=0;for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){float s=HH(x,y)+y*tilt;if(s>top)top=s;}
 float sc=(H-6)/(top+4);float*out=malloc(sizeof(float)*W*H*6);for(int i=0;i<W*H*6;i++)out[i]=0;
 // 每点的东西两侧地平线角，用来算山影
 float*he=malloc(4*NX*NY),*hw=malloc(4*NX*NY);for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){float a=0,b=0,z=HH(x,y);for(int k=2;k<260;k+=1+k/12){float t=(HH(x+k,y)-z)/k;if(t>a)a=t;t=(HH(x-k,y)-z)/k;if(t>b)b=t;}he[y*NX+x]=a;hw[y*NX+x]=b;}
 for(int X=0;X<W;X++){float fx=(float)X/W*NX;int x=fx;float tx=fx-x;int cur=H;for(int yy=0;yy<NY*2-2;yy++){float fy=yy*.5f;int y=fy;float ty=fy-y;
#define SA(A) ((A[(y)*NX+(x%NX)]*(1-tx)+A[(y)*NX+((x+1)%NX)]*tx)*(1-ty)+(A[(y+1)*NX+(x%NX)]*(1-tx)+A[(y+1)*NX+((x+1)%NX)]*tx)*ty)
   float z=SA(h);int sy=H-1-(int)((z+fy*tilt)*sc);if(sy<0)sy=0;if(sy<cur){int y0=y<2?2:y>NY-3?NY-3:y;float gx=(HS(x+2,y0)-HS(x-2,y0))/4,gy=(HS(x,y0+2)-HS(x,y0-2))/4;{float gX=(HS(x+3,y0)-HS(x-1,y0))/4,gY=(HS(x+1,y0+2)-HS(x+1,y0-2))/4;gx+=(gX-gx)*tx;gy+=(gY-gy)*tx;}float l=1/sqrtf(gx*gx+gy*gy+1);
     float gx6=(HH(x+7,y0)-HH(x-7,y0))/14;int ya=y0+7<NY?y0+7:NY-1,yb=y0-7>0?y0-7:0;float gy6=(HH(x,ya)-HH(x,yb))/(ya-yb);float steep=sqrtf(gx*gx+gy*gy);
     for(int q=sy;q<cur;q++){float*o=out+(q*W+X)*6;o[0]=-gx*l;o[1]=-gy*l;o[2]=l;o[3]=steep;o[4]=SA(he);o[5]=1+fy/NY; (void)gx6;(void)gy6;}
     cur=sy;}}
 }
 // 西侧地平线另存
 float*o2=calloc(W*H,4);for(int X=0;X<W;X++){float fx=(float)X/W*NX;int x=fx;float tx=fx-x;int cur=H;for(int yy=0;yy<NY*2-2;yy++){float fy=yy*.5f;int y=fy;float ty=fy-y;float z=SA(h);int sy=H-1-(int)((z+fy*tilt)*sc);if(sy<0)sy=0;for(int q=sy;q<cur;q++)o2[q*W+X]=SA(hw);if(sy<cur)cur=sy;}}
 FILE*f=fopen(v[1],"wb");fwrite(out,4,W*H*6,f);fwrite(o2,4,W*H,f);fclose(f);fprintf(stderr,"top %.1f max %.1f\n",top,mx);}
