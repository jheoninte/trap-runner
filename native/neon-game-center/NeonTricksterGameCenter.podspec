Pod::Spec.new do |s|
  s.name = 'NeonTricksterGameCenter'
  s.version = '1.0.0'
  s.summary = 'GameKit achievements for Neon Trickster'
  s.license = { :type => 'Proprietary' }
  s.homepage = 'https://www.comino.app/'
  s.author = 'INTEREST LLC.'
  s.source = { :git => 'https://github.com/jheoninte/trap-runner.git', :tag => s.version.to_s }
  s.source_files = 'ios/Sources/**/*.swift'
  s.ios.deployment_target = '15.0'
  s.swift_version = '5.9'
  s.frameworks = 'GameKit'
  s.dependency 'Capacitor'
end
