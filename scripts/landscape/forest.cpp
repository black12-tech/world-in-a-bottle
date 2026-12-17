// g++ -O3 -std=c++17 scripts/landscape/forest.cpp -lz -o ./forest
// ./forest forest.png
//
// A painter's cylindrical panorama of keyaki, maple and orchard trees.
// Orthographic projection in tangent coordinates, periodic in longitude.
// Red = opacity, green = diffuse radiance, blue = transmitted sunlight.
// The shader colours these coefficients. No lens filtering is baked in.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <zlib.h>

namespace grove {
using std::min;
using std::max;
using std::vector;
constexpr int W=8192,H=2048,SS=2,SW=W*SS,SH=H*SS;
constexpr double tau=6.283185307179586;
struct V {
    double x,y,z;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(double k)const{return {x*k,y*k,z*k};}
    double dot(V b)const{return x*b.x+y*b.y+z*b.z;}
    V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    V unit()const{return *this*(1./sqrt(dot(*this)+1e-15));}
};
uint32_t seed;
double rand01() {
    seed=seed*1664525u+1013904223u;
    return seed/4294967296.;
}
double range(double a,double b){return a+(b-a)*rand01();}
V radial(double a,double b){return {cos(a),-b,sin(a)};}
V jitter(double r){return {range(-r,r),range(-r,r),range(-r,r)};}
double sat(double a){return min(1.,max(0.,a));}

struct Pixel {uint8_t r,g,b;};
vector<Pixel> image(SW*SH);
vector<float> depth(SW*SH,-1e6),shadow(W*H,-1e6);
bool lighting;
const V sun=V{.61,-.94,-1}.unit();

V lightPlane(V p) {return {p.x+.61*p.z,p.y-.94*p.z,-p.z};}
double exposure(V p) {
    if(lighting)return 0;
    auto s=lightPlane(p);
    double total=0;
    for (int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++) {
        int x=(int(floor(s.x))+dx)&(W-1), y=int(s.y)+dy;
        if(y<0||y>=H)continue;
        double d=max(0.,shadow[y*W+x]-s.z-2.);
        total+=1./(1.+d*.069);
    }
    return total/9;
}
Pixel pigment(double g,double b){
    return {255,uint8_t(255*sat(g)),uint8_t(255*sat(b))};
}
void triangle(V a,V b,V c,Pixel col) {
    int w=lighting?W:SW, h=lighting?H:SH;
    auto &z=lighting?shadow:depth;
    if(lighting){a=lightPlane(a);b=lightPlane(b);c=lightPlane(c);}
    else {a.x*=SS;a.y*=SS;b.x*=SS;b.y*=SS;c.x*=SS;c.y*=SS;}
    int l=floor(min({a.x,b.x,c.x})),r=floor(max({a.x,b.x,c.x}));
    int top=max(0,int(floor(min({a.y,b.y,c.y}))));
    int end=min(h-1,int(floor(max({a.y,b.y,c.y}))));
    V u=b-a,v=c-a;
    double det=u.x*v.y-v.x*u.y;
    if(fabs(det)<1e-6)return;
    double k=1./det;
    for(int y=top;y<=end;y++){
        double t=y+.5-a.y, s=l+.5-a.x;
        double i=(s*v.y-t*v.x)*k,j=(t*u.x-s*u.y)*k;
        for(int x=l;x<=r;x++,i+=v.y*k,j-=u.y*k){
            if(i<0||j<0||i+j>1)continue;
            int at=y*w+(x&(w-1));
            double d=a.z+i*u.z+j*v.z;
            if(d<z[at])continue;
            z[at]=d;
            if(!lighting)image[at]=col;
        }
    }
}
void branch(V a,V b,double r,double R){
    V dir=(b-a).unit(), u=dir.cross({0,0,1}).unit();
    V v=dir.cross(u);
    int sides=r>3?10:4;
    V prev=u;
    double light=exposure((a+b)*.5);
    for(int j=1;j<=sides;j++){
        double ang=tau*j/sides;
        V next=u*cos(ang)+v*sin(ang);
        double nd=sat((prev+next).unit().dot(sun)*.72+.28);
        auto bark=pigment(.086+.043*light+nd*.32*light,.002);
        triangle(a+prev*r,a+next*r,b+prev*R,bark);
        triangle(a+next*r,b+next*R,b+prev*R,bark);
        prev=next;
    }
}

struct Tree {
    double h,leaf,vigour,spread,tint;
    // Folded blades in opposite staggered pairs on bent rachises.
    void sprig(V p,V d,double size,double hue){
        V q=p+d*size;
        branch(p,q,.45,.16);
        double phase=rand01()*tau;
        int n=int(range(7,14));
        for(int i=0;i<n;i++){
            double u=(i+1.)/n;
            V a=p+d*(u*size);
            V tip=(d*(.24+.45*u)+radial(phase+i*2.93+range(-.36,.36),range(-.6,.46))).unit();
            double len=leaf*range(.58,1.45);
            V b=a+tip*len;
            V cross=tip.cross(V{0,1,0}+jitter(.82)).unit();
            V mid=a+tip*(.5*len);
            double width=len*range(.21,.43);
            double tilt=range(-.4,.4);
            V normal=tip.cross(cross).unit();
            double nd=abs(normal.dot(sun));
            double light=exposure(mid);
            double bright=range(.73,1.27)*hue;
            double value=bright*(.33+.35*sqrt(light)+.33*nd*sqrt(light));
            double sky=light*sqrt(light)*(.44+.78*nd)*range(.72,1.28);
            for(int side : {-1,1}) {
                V edge=mid+(cross*side+normal*tilt)*width;
                Pixel col=pigment(value*(1+.16*side),sky*(1.+.14*side));
                triangle(a,edge,b,col);
            }
        }
    }
    void tuft(V p,V d,double hue) {
        double a=range(0,tau);
        int n=int(range(5,10)*vigour);
        for(int i=0;i<n;i++) {
            V way=(radial(a+2.4*i,range(-.42,1.2))+d*.68).unit();
            sprig(p,way,leaf*range(1.25,4.),hue*range(.76,1.21));
        }
    }
    void fork(V p,V d,double len,double r,int level,double hue) {
        V mid=p+(d+jitter(.16))*(.51*len);
        V tip=p+d*len;
        branch(p-d*(r*.4),mid,r,.84*r);
        branch(mid-d*(r*.28),tip,r*.86,r*.65);
        if(level==0){tuft(tip,d,hue);return;}
        double angle=range(0,tau);
        int n=rand01()<.36?3:2;
        if(level==1&&rand01()<.45)tuft(mid,d,hue);
        for(int i=0;i<n;i++){
            double f=i==0?1:range(.51,.94);
            V side=radial(angle+tau*i/n,range(-.45,.72));
            V direction=(d*range(.72,1.5)+side*range(.43,1.08)+jitter(.21)).unit();
            fork(p+d*(len*f),direction,len*range(.55,.8),r*range(.55,.76),level-1,hue*range(.9,1.08));
        }
    }
    void grow(double x,double y,double z,double lean) {
        V base{x,y,z},p=base;
        double a=rand01()*tau;
        int n=14;
        double radius=h*range(.013,.020);
        double low=range(.17,.34);
        for(int i=0;i<n;i++){
            double t=double(i)/(n-1);
            double rise=low+(.84-low)*t;
            V q=base+V{lean*rise,-h*rise,0}+radial(a,0)*(h*.016)+jitter(.007*h);
            double rad=radius*(1-.915*t);
            V sway=jitter((i==0?.016:.004)*h);
            if(i==0) {
                // A flared base with a shallow S-bend feeding the main fork.
                V prev=p;
                double thick=rad*1.82;
                for(int j=1;j<=9;j++){
                    double u=j/9.;
                    V next=p+(q-p)*u+sway*sin(u*tau*.5)+V{h*.011*sin(u*tau),0,0};
                    double rr=rad*(1+.65*exp(-10*u)+.17*(1-u));
                    branch(prev+V{0,rad*.21,0},next,thick,rr);
                    prev=next;thick=rr;
                }
            }else{
                V midway=(p+q)*.5+sway;
                branch(p+V{0,rad*.4,0},midway,rad*1.12,rad*1.05);
                branch(midway+V{0,rad*.4,0},q,rad*1.06,rad);
            }
            double lift=range(.13,.88)+t*t*1.42;
            V out=radial(a,lift).unit();
            double length=h*range(.132,.212)*(1.-.61*t*t)*spread;
            fork(q,out,length,rad*.65,4,tint*range(.84,1.18));
            a+=range(2.,2.76);
            p=q;
        }
    }
};
void forest(){
    seed=31415926;
    // Longitude, height, lean, breadth and crown density of landmark trees.
    const double specimens[][5]={
        {24,542,74,1.08,.93},{248,414,24,.93,.68},{600,277,-21,1,.81},
        {1090,693,-38,.95,1.11},{1340,437,33,1.15,.92},{1580,304,36,1.14,.7},
        {2150,526,30,.94,.94},{2320,642,57,.94,1.1},{2510,363,23,1.06,.78},
        {2940,321,-36,1.12,.73},{3450,687,68,1.06,1.17},{3540,372,37,.92,.87},
        {4240,536,-21,1.06,1.04},{4650,747,-41,1.,1.2},{4930,436,51,1.08,.82},
        {5350,236,-7,1.11,.72},{5670,468,53,1.08,.75},{5790,608,-74,1.08,1.12},
        {6120,336,65,1.05,.81},{6740,501,-29,1.16,1.04},{6920,772,42,1.08,1.38},
        {7140,479,58,1.08,.98},{7530,252,17,1.1,.67},{7870,524,55,1.1,.99}
    };
    for(auto &b:specimens){
        Tree t{b[1],3.2+b[1]*.006,b[4],b[3],range(.89,1.08)};
        t.grow(b[0],1280,range(-98,98),b[2]);
    }
    // Younger trees at the woodland edge soften the ground plane.
    for(auto &b:specimens) {
        double x=b[0];
        if(x>3500&&x<4500)continue;
        for(int j=0;j<4;j++){
            Tree coppice{range(95,228),range(2.5,3.7),.66,range(.81,1.14),range(.68,1.18)};
            V p{x+range(-144,144),1280+range(-8,25),range(80,150)};
            double a=range(0,tau);
            for(int i=0;i<7;i++) {
                V d=radial(a+i*2.4,range(.65,3.)).unit();
                coppice.fork(p,d,coppice.h*range(.26,.47),2.4,3,coppice.tint);
            }
        }
    }
    // Low, broken azalea hedges and roadside growth.
    for(double x=0;x<W;x+=range(24,54)){
        double base=1280+range(16,43),h=range(26,92);
        Tree bush{h,3.,.87,1.,range(.75,1.12)};
        double a=range(0,tau);
        for(int i=0;i<10;i++) {
            V dir=radial(a+i*2.4,range(.3,2.)).unit();
            bush.fork({x,base,180},dir,h*.36,1.,2,bush.tint);
        }
    }
}

void be32(vector<uint8_t>&dst,uint32_t v){
    for(int shift:{24,16,8,0})dst.push_back((v>>shift)&255);
}
void chunk(FILE *fp,const char*type,const vector<uint8_t>&bytes){
    vector<uint8_t> header,tail;
    be32(header,bytes.size());
    fwrite(header.data(),1,4,fp);
    fwrite(type,1,4,fp);
    if(bytes.size())fwrite(bytes.data(),1,bytes.size(),fp);
    auto crc=crc32(0,(const Bytef*)type,4);
    if(bytes.size())crc=crc32(crc,bytes.data(),bytes.size());
    be32(tail,crc);fwrite(tail.data(),1,4,fp);
}
bool save(const char*file){
    FILE *fp=fopen(file,"wb");if(!fp)return false;
    fwrite("\x89PNG\r\n\x1a\n",1,8,fp);
    vector<uint8_t> hdr;
    be32(hdr,W);be32(hdr,H);
    hdr.insert(hdr.end(),{8,2,0,0,0});
    chunk(fp,"IHDR",hdr);
    vector<uint8_t> raw;
    raw.reserve(H*(1+W*3));
    for(int y=0;y<H;y++){
        raw.push_back(0);
        for(int x=0;x<W;x++){
            int r=0,g=0,b=0;
            for(int dy=0;dy<SS;dy++)for(int dx=0;dx<SS;dx++){
                Pixel p=image[(y*SS+dy)*SW+x*SS+dx];
                r+=p.r;g+=p.g;b+=p.b;
            }
            for(int sum:{r,g,b})raw.push_back((sum+SS*SS/2)/(SS*SS));
        }
    }
    uLongf length=compressBound(raw.size());
    vector<uint8_t> compressed(length);
    if(compress2(compressed.data(),&length,raw.data(),raw.size(),4)!=Z_OK)return false;
    compressed.resize(length);
    chunk(fp,"IDAT",compressed);chunk(fp,"IEND",{});
    return fclose(fp)==0;
}
} // namespace grove
int main(int argc,char**argv){
    if(argc!=2)return 2;
    grove::lighting=true;grove::forest();
    grove::lighting=false;grove::forest();
    return grove::save(argv[1])?0:1;
}
