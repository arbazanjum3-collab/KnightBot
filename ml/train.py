"""Run from the project root with Python 3.12 and TensorFlow 2.20."""
import os, sys, struct, json
from pathlib import Path
os.environ.setdefault("TF_NUM_INTRAOP_THREADS","4")
os.environ.setdefault("TF_NUM_INTEROP_THREADS","1")
import numpy as np
import tensorflow as tf
tf.keras.utils.set_random_seed(41)
buf=Path(sys.argv[1]).read_bytes()
offset=0
data=[]
while offset<len(buf):
    game,ply,y,n=struct.unpack_from("<4H",buf,offset)
    offset+=8
    choices=np.frombuffer(buf,"<u2",n,offset)
    offset+=2*n
    board=np.frombuffer(buf,np.uint8,1152,offset)
    offset+=1152
    data.append((game,ply,y,choices,board))
games,ply,labels,choices,boards=zip(*data)
x=np.stack(boards).reshape(-1,8,8,18)
g=np.array(games)
y=np.array(labels,np.int32)
ids=np.full((len(g),max(map(len,choices))),-1,np.int32)
for i,c in enumerate(choices): ids[i,:len(c)]=c
total=int(g.max()+1)
train,val,test=np.split(np.arange(len(g)),np.searchsorted(g,[int(total*.8),int(total*.9)]))
print('splits',[(len(np.unique(g[i])),len(i)) for i in (train,val,test)])
conv=tf.keras.layers.Conv2D
model=tf.keras.Sequential([tf.keras.Input((8,8,18)),*[conv(24,3,padding="same",activation="relu") for _ in range(3)],conv(73,1)])
opt=tf.keras.optimizers.Adam(.002)
def predict(b,a):
    logits=tf.reshape(model(tf.cast(b,tf.float32)),(-1,64*73))
    return tf.where(a>=0,tf.gather(logits,tf.maximum(a,0),batch_dims=1),-1e9)
@tf.function(reduce_retracing=True)
def step(b,a,t):
    with tf.GradientTape() as tape:
        loss=tf.reduce_mean(tf.nn.sparse_softmax_cross_entropy_with_logits(labels=t,logits=predict(b,a)))
    opt.apply_gradients(zip(tape.gradient(loss,model.trainable_variables),model.trainable_variables))
def batches(index):
    for start in range(0,len(index),256):yield index[start:start+256]
def evaluate(index):
    scores=np.concatenate([predict(x[i],ids[i]).numpy() for i in batches(index)])
    rank=(np.argsort(-scores,axis=1,kind='stable')==y[index,None]).argmax(1)
    n=(ids[index]>=0).sum(1)
    return dict(positions=len(index),top1=float(np.mean(rank==0)),top5=float(np.mean(rank<5)),random1=float(np.mean(1/n)),random5=float(np.minimum(1,5/n).mean()))
best=-1
for epoch in range(int(sys.argv[2]) if len(sys.argv)>2 else 4):
    for i in batches(np.random.permutation(train)):step(x[i],ids[i],y[i])
    metrics=evaluate(val)
    print(epoch+1,metrics,flush=True)
    if metrics['top1']>best:
        best=metrics['top1']
        weights=model.get_weights()
        chosen=epoch+1
model.set_weights(weights)
report={'epoch':chosen,'train':len(train),'validation':evaluate(val),'test':evaluate(test),'after10plies':evaluate(test[np.array(ply)[test]>=10])}
print(report)
Path('ml/results.json').write_text(json.dumps(report,indent=2))
Path('public').mkdir(exist_ok=True)
np.concatenate([w.flatten() for w in weights]).astype('<f4').tofile('public/policy.bin')
Path('ml/reference.json').write_text(json.dumps(model(x[:1].astype('float32')).numpy().flatten().tolist()))
