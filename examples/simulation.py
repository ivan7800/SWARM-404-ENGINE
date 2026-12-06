import os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from sdk.client import SwarmClient
s=SwarmClient(os.environ['SWARM_TOKEN']);print(s.status());print(s.step(3));print(s.agent(0))
